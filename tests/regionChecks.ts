import { bind } from "../src/bindings"
import { testView } from "../src/testing"
import { boundary } from "../src/regions"
import { onCleanup, onMount, signal } from "../src/framework"
import { each } from "../src/list"
import { html, render } from "../src/template"
import { inline } from "../src/styles"
import { dependencies } from "../src/diagnostics"

export async function checkRegions() {
  const root = document.createElement("div")
  const dispose = render(root, () => {
    onCleanup(() => { throw Error("failed cleanup") })
    return html`<button>Close</button>`
  })
  let failure: unknown
  try { dispose() } catch (error) { failure = error }
  if (!(failure instanceof AggregateError) || root.hasChildNodes())
    throw Error("Failed cleanup must report the error and still clear the view")

  await checkClones()
  await checkExpressions()
  await checkFields()
  const [rows, replace] = signal([1, 2])
  await testView(() => html`<table><tbody>
    ${each(rows, n => n, n => html`<tr><td>${n}</td></tr>`)}
  </tbody></table>`, view => {
    const first = view.get("tbody tr")
    replace([2, 1, 3])
    if (view.get("tbody tr:nth-child(2)") !== first || view.get("tbody").textContent?.trim() !== "213")
      throw Error("Table rows lost placement or identity")
  })
  let attempts = 0, stops = 0
  const [value, set] = signal(1)
  await testView(() => {
    const panel = boundary(() => {
      onCleanup(() => { stops++ })
      if (++attempts === 1) throw Error("setup")
      return html`<b>${() => {
        if (value() === 2) throw Error("update")
        return value()
      }}</b>`
    }, (error, retry) => html`<button @click=${retry}>${String(error)}</button>`)
    return html`${panel}<span>${value}</span>`
  }, view => {
    if (view.get("button").textContent !== "Error: setup") throw Error("Initial failure")
    view.click("button")
    set(2)
    if (view.get("button").textContent !== "Error: update" || view.get("span").textContent !== "2")
      throw Error("Sibling update lost")
    set(3)
    view.click("button")
    if (view.get("b").textContent !== "3") throw Error("Retry failed")
  })
  if (stops !== 3) throw Error("Leaked boundary child")

  await testView(() => boundary(
    () => boundary(() => {
      onMount(() => { throw Error("mount") })
      return html`<i>Starting</i>`
    }, () => { throw Error("fallback") }),
    error => html`<b>${String(error)}</b>`,
  ), view => {
    if (view.get("b").textContent !== "Error: fallback") throw Error("Missing outer fallback")
  })

  const dest = document.createElement("div")
  dest.append("Keep")
  await testView(() => {
    const drink = "Tea"
    const host = document.createElement("div")
    dest.append(host)
    onCleanup(() => host.remove())
    const dispose = render(host, () => html`<i>${drink}</i><b>${value}</b>`)
    onCleanup(dispose)
    return html`<p>Receipt</p>`
  }, () => {
    set(4)
    if (dest.textContent !== "KeepTea4") throw Error("Nested render lost label or update")
  })
  if (dest.childNodes.length !== 1 || dest.textContent !== "Keep") throw Error("Nested render cleanup")
}

// Sharing a literal must never share an instance's nodes, values or handlers.
async function checkClones() {
  const [first, set] = signal("A")
  const clicks: string[] = []
  const row = (id: string, read: () => string) => html`
    <section data-slot=${id}><!-- spacer -->${html`<i>${id}</i>`}${read}${id}
      <select .value=${read}><option>A</option><option>B</option></select>
      <button @click=${() => clicks.push(id)}>Pick</button>
    </section>`
  await testView(() => html`${row("one", first)}${row("two", () => "B")}`, view => {
    const one = 'section[data-slot="one"]', two = 'section[data-slot="two"]'
    const selected = (row: string) => (view.get(row + " select") as HTMLSelectElement).value
    if (selected(one) !== "A" || selected(two) !== "B") throw Error("Options bound out of order")
    set("B")
    view.click(two + " button")
    view.click(one + " button")
    if (selected(one) !== "B" || !view.get(one).textContent?.startsWith("oneBone")
        || !view.get(two).textContent?.startsWith("twoBtwo") || clicks.join() !== "two,one")
      throw Error("Template clones shared a binding or lost an adjacent expression")
  })
}

async function checkFields() {
  let saved = ""
  function key(event: Event) {
    if (event instanceof KeyboardEvent && event.key === "Enter" && event.currentTarget instanceof HTMLInputElement)
      saved = event.currentTarget.value
  }
  const field = { current: null as HTMLInputElement | null }
  await testView(() => html`<input ref=${field} @keydown=${key} value="Tea">`, () => {
    field.current!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }))
    if (saved !== "Tea") throw Error("Keyboard handler missed Enter")
  })

  const [name, edit] = signal("")
  const [locked, lock] = signal(false)
  const [replacement, swap] = signal(false)
  const [second, rename] = signal("Mocha")
  const first = bind(name, edit)
  const other = bind(second, rename)
  let detached!: HTMLInputElement
  await testView(() => html`
    <input ${bind(locked, lock)} type="checkbox">
    <button disabled=${locked} aria-pressed=${locked}>Lock</button>
    <i hidden=${"until-found"}></i>
    ${() => html`<input type="text" ref=${field} ${replacement() ? other : first}
       ${inline({ height: "26px" })}>`}
  `, view => {
    const button = view.get("button") as HTMLButtonElement
    if (view.get("i").getAttribute("hidden") !== "until-found") throw Error("Lost hidden string value")
    if (button.disabled || button.getAttribute("aria-pressed") !== "false")
      throw Error("Expected absent disabled and explicit ARIA false")
    view.input("[type=checkbox]", true)
    if (!locked() || !button.disabled) throw Error("Checkbox failed to lock button")
    lock(false)
    if (button.disabled || (view.get("input") as HTMLInputElement).checked)
      throw Error("Checkbox or disabled binding lost synchronization")
    detached = field.current!
    swap(true)
    if (field.current !== detached || detached.value !== "Mocha" || detached.style.height !== "26px")
      throw Error("Failed to reattach a field to a reused element")
    view.input("[type=text]", "Tea")
    if (second() !== "Tea" || name() !== "") throw Error("Stale model received a field edit")
  })
  detached.value = "Latte"
  detached.dispatchEvent(new Event("input"))
  if (field.current || second() !== "Tea") throw Error("Detached input retained a binding")
  let rejected = false
  try {
    await testView(() => html`<input ${first} ${other}>`, () => {})
  } catch (error) {
    if (!(error instanceof Error && error.message.includes("one bind()"))) throw error
    rejected = true
  }
  if (!rejected) throw Error("Accepted duplicate form bindings")
  const [cups, set] = signal(2)
  const quantity = bind(cups, set, { normalize: n => Math.min(6, n) })
  await testView(() => html`
    <input type="text" ${bind(name, edit)}>
    <input type="number" ${quantity}>`, view => {
    const field = view.get("input") as HTMLInputElement
    field.value = "あ"
    view.fire("input", new InputEvent("input", { isComposing: true }))
    if (name() !== "") throw Error("Committed an unfinished composition")
    view.fire("input", new InputEvent("input"))
    if (name() !== "あ") throw Error("Lost the completed input")

    const numeric = 'input[type="number"]'
    for (const value of ["12", "12", ""]) {
      view.input(numeric, value)
      if (cups() !== 6 || (view.get(numeric) as HTMLInputElement).value !== "6")
        throw Error("Failed to restore the confirmed quantity")
    }
  })
}

async function checkExpressions() {
  const field = { current: null as HTMLInputElement | null }
  const [visible, toggle] = signal(true)
  await testView(() => html`${() => visible() ? html`<input ref=${field}>` : null}`, view => {
    const first = view.get("input")
    if (field.current !== first) throw Error("Missing input reference")
    toggle(false)
    if (field.current !== null) throw Error("Removed input retained")
    toggle(true)
    if (field.current !== view.get("input") || field.current === first)
      throw Error("New input reference missing")
  })
  if (field.current !== null) throw Error("Input retained after disposal")


  let setups = 0
  function editor() {
    setups++
    const [draft, edit] = signal("")
    return html`<input ${bind(draft, edit)}><span>${draft}</span>`
  }
  await testView(() => html`${editor}`, view => {
    view.input("input", "Oat")
    if (setups !== 1 || view.get("span").textContent !== "Oat")
      throw Error("A field edit reran its enclosing view")
  })

  const before = dependencies().length
  const [id, select] = signal(1)
  const [label, rename] = signal("Tea")
  const clicks: number[] = []
  const shop = "Bar "
  const view = () => {
    const n = id()
    if (n === 0) return "<b>Closed</b>"
    if (n < 0) return Array.from({ length: -n }, (_, i) => html`<i>${i}</i>`)
    return html`<input><button title=${String(n)} ${inline(n === 1 ? { color: "red" } : {})}
      @click=${() => { clicks.push(n) }}>${() => shop + label() + n}</button>`
  }
  await testView(() => html`<main>${view}</main>`, test => {
    const input = test.get("input") as HTMLInputElement
    const button = test.get("button")
    input.value = "Oat"
    const observers = dependencies().length
    for (let i = 2; i <= 100; i++) select(i)
    if (dependencies().length !== observers) throw Error("Leaked template bindings")
    rename("Latte")
    button.click()
    if (input !== test.get("input") || input.value !== "Oat" || button !== test.get("button")
      || button.title !== "100" || button.style.color || button.textContent !== "Bar Latte100"
      || clicks.join() !== "100") throw Error("Stale binding or replaced input")
    select(0)
    button.click()
    rename("Chai")
    if (clicks.length !== 1 || button.textContent !== "Bar Latte100" ||
        test.get("main").textContent !== "<b>Closed</b>" || test.get("main").children.length)
      throw Error("Detached template still active or dynamic markup parsed")
    select(-3)
    const first = test.get("i")
    select(-1)
    if (first !== test.get("i") || test.get("main").children.length !== 1)
      throw Error("Array positions lost")
    select(1)
    if (input === test.get("input") || test.get("button").textContent !== "Bar Chai1")
      throw Error("Branch reused after removal")
  })
  if (dependencies().length !== before) throw Error("Expression survived disposal")
}
