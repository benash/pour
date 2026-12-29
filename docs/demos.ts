export * from "./basics"
import { inlineCss } from "./inlineCss"
import { match } from "./match"
import { returning } from "./returning"
import { latestRequest } from "./latestRequest"
import {
  signal, computed, effect, html, onCleanup, render, each, batch, type View,
  onMount, onUpdate, bind, classes, inline, css, queryParam, boundary, svg,
} from "../src"
export * from "./examples"
export { functionCard, jsxCard } from "./composition"

export function reviewOrder() {
  const [name, rename] = signal("")
  const [delivery, toggle] = signal(false)
  const [address, move] = signal("")
  const draft = computed(() => ({ name: name(), deliver: delivery(), address: address() }))
  const [reviewed, review] = signal<ReturnType<typeof draft> | null>(null)
  const [receipt, print] = signal("No orders yet")
  const approved = computed(() => reviewed() !== null && reviewed() === draft())
  const problem = computed(() => {
    if (!name().trim()) return "Enter a name."
    if (delivery() && !address().trim()) return "Enter a delivery address."
    return ""
  })
  function summary() {
    const { name, deliver, address } = draft()
    return name.trim() + (deliver ? " · " + address.trim() : " · Pickup")
  }
  function reset() {
    batch(() => { rename(""); toggle(false); move(""); review(null) })
  }
  function submit(event: Event) {
    event.preventDefault()
    if (problem()) return
    if (!approved()) return review(draft())
    print("Saved for " + summary())
    reset()
  }
  return html`<form class="order-form" @submit=${submit}>
    <label>Name <input ${bind(name, rename)}></label>
    <label><input type="checkbox" ${bind(delivery, toggle)}> Deliver</label>
    ${() => delivery() ? html`<label>Address
      <input ${bind(address, move)}>
    </label>` : null}
    <p role="status">${() => problem() || (approved() ? summary() : "Ready to review")}</p>
    <div><button disabled=${() => !!problem()}>${() => approved() ? "Confirm" : "Review"}</button>
      <button type="button" @click=${reset}>Reset</button></div>
    <aside>${receipt}</aside>
  </form>`
}

export function setupTrap() {
  const [drink, change] = signal("Tea")
  function Editor(label: string | (() => string)) {
    const [note, edit] = signal("")
    return html`<label>${label}
      <input placeholder="Milk preference" ${bind(note, edit)}>
    </label>`
  }

  return html`
    <button @click=${() => change(drink() === "Tea" ? "Latte" : "Tea")}>
      Change drink
    </button>
    <div class="study-row">
      <b>Rebuild</b>${() => Editor(drink())}
    </div>
    <div class="study-row">
      <b>Pass getter</b>${Editor(drink)}
    </div>`
}

export function lazyChild() {
  const [open, toggle] = signal(false)
  const [stops, record] = signal(0)

  function Details() {
    const [shots, set] = signal(1)
    onCleanup(() => record.update(n => n + 1))
    return html`<button @click=${() => set(shots() + 1)}>
      Add shot · ${shots}
    </button>`
  }

  function Drawer(body: () => View) {
    return html`
      <button @click=${() => toggle(!open())}>
        ${() => open() ? "Close" : "Customize"}
      </button>
      ${() => open() ? body() : null}`
  }

  return html`
    ${Drawer(Details)}
    <p>Details cleaned up · ${stops}</p>`
}

export function orderTree() {
  const [items, update] = signal(["Tea", "Mocha", "Latte"])
  const reverse = () => update([...items()].reverse())

  function Notes(drink: string) {
    const [note, edit] = signal("")
    return html`<input aria-label=${drink} placeholder="Add a note"
      ${bind(note, edit)}>`
  }

  function Ticket(drink: string) {
    return html`<label class="study-row">
      <b>${drink}</b>${Notes(drink)}
    </label>`
  }

  function Queue() {
    return each(items, drink => drink, read => Ticket(read()))
  }

  return html`<button @click=${reverse}>Reverse queue</button>
    ${Queue()}`
}

export function dualCss() {
  const [ready, set] = signal(false)
  const [pinned, pin] = signal(true)

  const rules = css`
    padding: 12px;
    border-radius: 10px;
    color: white;
    background-color: ${() => ready() ? "#087057" : "#7342a3"};
  `
  const override = inline({
    backgroundColor: () => pinned() ? "#964017" : null,
  })

  return html`
    <div ${rules}>Rule alone</div>
    <div ${rules} ${override}>Rule + inline</div>
    <div ${override} ${rules}>Inline + rule</div>
    <button @click=${() => set(!ready())}>
      ${() => ready() ? "Rule → purple" : "Rule → green"}
    </button>
    <button @click=${() => pin(!pinned())}>
      ${() => pinned() ? "Remove inline" : "Restore inline"}
    </button>`
}

export function bareTicket() {
  const shape = inline({ borderRadius: "24px" })

  function Ticket(name: string) {
    const [ready, set] = signal(false)
    const [open, show] = signal(false)
    const ink = () => ready() ? "#087057" : "#7342a3"
    const action = css`
      &:enabled { background: ${ink}; }
      &:hover { text-decoration: underline; }
    `

    return html`
      <article class="attachment">
        <strong>${name}</strong>
        <button ${shape} ${action} @click=${() => set(!ready())}>
          ${() => ready() ? "Ready" : "Brewing"}
        </button>
        <label><input type="checkbox" .checked=${open} @change=${() => show(!open())}> Extras</label>
        ${() => open() ? html`<footer><button @click=${() => show(false)}>Hide extras</button></footer>` : null}
      </article>`
  }
  return html`${Ticket("Latte")}${Ticket("Mocha")}`
}

export function sheetTicket() {
  const [narrow, limit] = signal(false)

  function Ticket(name: string) {
    const [ready, set] = signal(false)
    const [open, show] = signal(false)
    const ink = () => ready() ? "#087057" : "#7342a3"
    return () => {
      const sheet = narrow() ? css`
        & > button {
          border-radius: 24px;
          background: ${ink};
          &:hover { text-decoration: underline; }
        }
      ` : css`
        & button {
          border-radius: 24px;
          background: ${ink};
          &:hover { text-decoration: underline; }
        }
      `

      return html`
        <article class="attachment" ${sheet}>
          <strong>${name}</strong>
          <button @click=${() => set(!ready())}>
            ${() => ready() ? "Ready" : "Brewing"}
          </button>
          <label><input type="checkbox" .checked=${open} @change=${() => show(!open())}> Extras</label>
          ${() => open() ? html`<footer><button @click=${() => show(false)}>Hide extras</button></footer>` : null}
        </article>`
    }
  }
  return html`
    <label><input type="checkbox" @change=${() => limit(!narrow())}> Direct children only</label>
    ${Ticket("Latte")}${Ticket("Mocha")}`
}

export function pickupField() {
  const [name, edit] = signal("Sam")
  const [locked, lock] = signal(false)
  const customer = bind(name, edit)
  const field = { current: null as HTMLInputElement | null }

  return html`
    <label>Pickup <input ${customer} ref=${field} disabled=${locked}></label>
    <label><input type="checkbox" ${bind(locked, lock)}> Lock</label>
    <button disabled=${locked} @click=${() => field.current?.select()}>
      Select name
    </button>
    <p>Order for ${name}</p>`
}

export function cups() {
  const [cups, set] = signal(1)
  const add = () => set(cups() + 1)
  const clear = () => set(0)
  return html`<strong>Cups · ${cups}</strong>
    <button @click=${add}>Add a cup</button>
    <button @click=${clear}>Clear</button>`
}

export function editHistory() {
  const [edits, set] = signal({ values: ["Tea"], at: 0 })
  const drink = () => edits().values[edits().at]

  function choose(value: string) {
    if (value === drink()) return
    const { values, at } = edits()
    set({ values: [...values.slice(0, at + 1), value], at: at + 1 })
  }
  function move(step: number) {
    set.update(h => ({ ...h, at: h.at + step }))
  }
  return html`
    <strong>${drink}</strong>
    <button @click=${() => choose("Latte")}>Latte</button>
    <button @click=${() => choose("Chai")}>Chai</button>
    <button disabled=${() => !edits().at}
      @click=${() => move(-1)}>Undo</button>
    <button disabled=${() => edits().at === edits().values.length - 1}
      @click=${() => move(1)}>Redo</button>
    <p>History · ${() => edits().values.join(" → ")}</p>`
}

export function filterMenu() {
  const menu = ["Latte", "Iced tea", "Tea", "Mocha"]
  const [query, edit] = signal("")
  const matches = computed(() => {
    const term = query().trim().toLowerCase()
    return menu.filter(drink => drink.toLowerCase().includes(term))
  })
  return html`
    <label>Find a drink <input ${bind(query, edit)}></label>
    <button @click=${() => edit("")}>Clear</button>
    <p>${() => matches().length} of ${menu.length} drinks</p>
    <p>${() => matches().join(" · ") || "No drinks found"}</p>`
}

export function toggle() {
  const [iced, set] = signal(false)
  const flip = () => set.update(was => !was)
  return html`<p>${() => iced() ? "Iced" : "Hot"} latte</p>
    <button @click=${flip}>Switch temperature</button>`
}

export function bill() {
  const [qty, set] = signal(1)
  const total = computed(() => qty() * 4)
  return html`<strong>Total · $${total}</strong>
    <button @click=${() => set(qty() + 1)}>
      Add latte · ${qty} in cart
    </button>`
}

export function meter() {
  const [level, set] = signal(1)
  const gauge = document.createElement("progress")
  gauge.max = 4
  effect(() => { gauge.value = level() })
  return html`${gauge}
    <button @click=${() => set((level() + 1) % 5)}>
      Pour · ${level} / 4
    </button>`
}

export function fetchCustomer() {
  type Result = {
    seq: number, id: number, status: "ok" | "cancelled" | "error",
    name: string, ms: number, bytes: number
  }
  const [history, save] = signal<Result[]>([])
  const [totals, setTotals] = signal({ ok: 0, cancelled: 0, error: 0, ms: 0, bytes: 0 })
  const [pending, queue] = signal(0)
  const [loading, display] = signal("")
  let sequence = 1
  let pair = false
  let timer: ReturnType<typeof setTimeout> | undefined

  // The effect runs once per request, including the first customer.
  const [request, start] = signal(1)
  effect(() => {
    const seq = request()
    if (!seq) return
    const id = (seq - 1) % 10 + 1
    const url = "https://jsonplaceholder.typicode.com/users/" + id
    const controller = new AbortController()
    const { signal } = controller
    display("Fetching user " + id + "…")
    let done = false
    const begin = performance.now()
    fetch(url, { signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw Error("HTTP " + response.status)
        const body = await response.arrayBuffer()
        const ms = performance.now() - begin
        const user = JSON.parse(new TextDecoder().decode(body))
        if (signal.aborted) return
        done = true
        record({ seq, id, status: "ok",
          name: user.name, ms, bytes: body.byteLength })
      })
      .catch(error => {
        if (signal.aborted) return
        done = true
        record({ seq, id, status: "error", name: String(error),
          ms: performance.now() - begin, bytes: 0 })
      })
    return () => {
      if (done) return
      const ms = performance.now() - begin
      controller.abort()
      record({ seq, id, status: "cancelled",
        name: "Cancelled", ms, bytes: 0 })
    }
  })

  // Only a settled request advances the queue.
  function record(row: Result) {
    save.update(rows => [row, ...rows].slice(0, 12))
    setTotals.update(t => ({
      ...t, [row.status]: t[row.status] + 1,
      bytes: t.bytes + row.bytes,
      ms: t.ms + (row.status === "ok" ? row.ms : 0),
    }))
    if (row.status === "cancelled") return
    display("")
    if (pending()) timer = setTimeout(advance, 300)
  }
  function advance() {
    const count = pair ? 2 : 1
    queue(pending() - count)
    for (let i = 0; i < count; i++) start(++sequence)
  }
  function run(burst: boolean) {
    pair = burst
    queue(10)
    advance()
  }
  function stop() {
    clearTimeout(timer)
    queue(0)
    start(0)
    display("")
  }
  onCleanup(() => clearTimeout(timer))
  const idle = () => !pending() && !loading()
  const waiting = () => pending() > 0
  const duration = (ms: number) => ms < 1 ? "<1 ms" : Math.round(ms) + " ms"
  const average = () => totals().ok ? duration(totals().ms / totals().ok) : "—"
  return html`<div class="bench">
    <div class="actions">
      <button disabled=${waiting} @click=${() => start(++sequence)}>Next customer</button>
      <button disabled=${waiting} @click=${() => run(false)}>Queue 10</button>
      <button disabled=${waiting} @click=${() => run(true)}>Burst 10</button>
      <button disabled=${idle} @click=${stop}>Stop</button>
    </div>
    <div class="activity" aria-live="polite">
      <b>${() => loading() || (waiting() ? "Between requests" : "Idle")}</b>
      <span>${pending} queued</span>
    </div>
    <div class="totals">
      <span>Avg fetch<b>${average}</b></span>
      <span>JSON bytes<b>${() => totals().bytes.toLocaleString()}</b></span>
      <span>Received<b>${() => totals().ok}</b></span>
      <span>Cancelled<b>${() => totals().cancelled}</b></span>
      <span>Errors<b>${() => totals().error}</b></span>
      <span>Requests<b>${() => totals().ok + totals().cancelled + totals().error + Number(!!loading())}</b></span>
    </div>
    <div class="requests">
      <div class="line"><span>ID</span><span>Latest first</span><span>Time</span><span>Bytes</span></div>
      ${each(history, row => row.seq, read => {
        const row = read()
        return html`<div class=${"line " + row.status}>
          <span>${row.id}</span><span>${row.name}</span>
          <span>${duration(row.ms)}</span><span>${row.bytes || "—"}</span>
        </div>`
      })}
    </div>
  </div>`
}

export function debounce() {
  const [draft, edit] = signal("")
  const [saved, save] = signal("")
  effect(() => {
    const text = draft()
    const id = setTimeout(() => save(text), 600)
    return () => clearTimeout(id)
  })
  return html`<label>Note <input ${bind(draft, edit)}></label>
    <p>Saved · ${() => saved() || "—"}</p>`
}

export function together() {
  const [n, set] = signal(0)
  const [log, show] = signal("")
  let runs = 0
  effect(() => show(n() + " cups · " + ++runs + " runs"))
  function pair() {
    set(n() + 1)
    set(n() + 1)
  }
  return html`<p>${log}</p>
    <button @click=${pair}>Two writes</button>
    <button @click=${() => batch(pair)}>Batched</button>`
}

export function compareBatch() {
  // Six cups move between the shelf and the order.
  function record(read: () => number) {
    const totals: number[] = []
    effect(() => { totals.push(read()) })
    totals.length = 0 // Ignore setup.
    const [log, show] = signal("—")
    return { log, publish: () => show(totals.splice(0).join(" → ")) }
  }
  function split() {
    const [stock, restock] = signal(6)
    const [order, add] = signal(0)
    const trace = record(() => stock() + order())
    function move(n: number) {
      restock(stock() - n)
      add(order() + n)
    }
    return { move, ...trace }
  }
  const direct = split()
  const grouped = split()
  const [state, set] = signal({ stock: 6, order: 0 })
  const single = record(() => state().stock + state().order)

  function transfer(n: number) {
    direct.move(n)
    batch(() => grouped.move(n))
    set({ stock: state().stock - n, order: state().order + n })
    for (const trace of [direct, grouped, single]) trace.publish()
  }

  return html`
    <p>Shelf · ${() => state().stock} / Order · ${() => state().order}</p>
    <button @click=${() => transfer(1)}
      disabled=${() => !state().stock}>Add cup</button>
    <button @click=${() => transfer(-1)}
      disabled=${() => !state().order}>Return cup</button>
    <b>Totals seen by each effect</b>
    <div class="readouts">
      <p>Two writes <b>${direct.log}</b></p>
      <p>With batch <b>${grouped.log}</b></p>
      <p>One object <b>${single.log}</b></p>
    </div>`
}

export function cleanup() {
  const [open, set] = signal(false)
  const [seconds, tick] = signal(0)
  function Timer() {
    const id = setInterval(() => tick.update(n => n + 1), 1000)
    onCleanup(() => clearInterval(id))
    return html`<p>Brewing…</p>`
  }
  return html`<strong>${seconds}s</strong>
    <button @click=${() => set(!open())}>
      ${() => open() ? "Pause" : "Start"}
    </button>
    ${() => open() ? Timer() : null}`
}

export function cleanupLifetime() {
  const [open, set] = signal(false)
  const [name, rename] = signal("Ana")
  const [direct, countDirect] = signal(0)
  const [tracked, countTracked] = signal(0)

  function Ticket() {
    // Register once for this ticket.
    onCleanup(() => countDirect.update(n => n + 1))
    const label = document.createElement("b")
    effect(() => {
      label.textContent = name()
      return () => countTracked.update(n => n + 1)
    })
    return label
  }

  return html`
    <button @click=${() => set(!open())}>
      ${() => open() ? "Close" : "Open"}
    </button>
    <button disabled=${() => !open()}
      @click=${() => rename(name() === "Ana" ? "Sam" : "Ana")}>
      Rename
    </button>
    <p>Ticket · ${() => open() ? Ticket() : "Closed"}</p>
    <div class="readouts">
      <p>View cleanups <b>${direct}</b></p>
      <p>Effect cleanups <b>${tracked}</b></p>
    </div>`
}

export function returnedTimer() {
  const [open, set] = signal(false)
  const [seconds, tick] = signal(0)
  const Timer = returning(() => {
    const id = setInterval(() => tick.update(n => n + 1), 1000)
    return {
      view: html`<p>Brewing…</p>`,
      cleanup: () => clearInterval(id),
    }
  })
  return html`<strong>${seconds}s</strong>
    <button @click=${() => set(!open())}>
      ${() => open() ? "Pause" : "Start"}
    </button>
    ${() => open() ? Timer() : null}`
}

export function failedSetup() {
  const [early, countEarly] = signal(0)
  const [late, countLate] = signal(0)

  function test() {
    // A private event source stands in for incoming orders.
    const orders = new EventTarget()
    function listen(count: () => void) {
      orders.addEventListener("order", count)
      return () => orders.removeEventListener("order", count)
    }
    function view(): Node { throw Error("Printer offline") }

    function registered() {
      onCleanup(listen(() => countEarly.update(n => n + 1)))
      return view()
    }
    const returned = returning(() => {
      const cleanup = listen(() => countLate.update(n => n + 1))
      return { view: view(), cleanup }
    })

    for (const start of [registered, returned]) {
      try { render(document.createElement("div"), start) } catch { /* Both setups failed. */ }
    }
    orders.dispatchEvent(new Event("order"))
  }
  return html`<button @click=${test}>Fail setup and send order</button>
    <p>Orders received after failure</p>
    <p>onCleanup · ${early}</p>
    <p>Returned cleanup · ${late}</p>`
}

export function reactiveHTML() {
  type Drink =
    | { kind: "brewing", minutes: number }
    | { kind: "ready", shelf: string }
    | { kind: "failed", reason: string }

  const [drink, set] = signal<Drink>({ kind: "brewing", minutes: 2 })
  function Status() {
    const d = drink()
    switch (d.kind) {
      case "brewing":
        return html`<p>${d.minutes} min left</p>
          <input aria-label="Note" placeholder="Write a note">
          <button @click=${() => set({
            ...d, minutes: d.minutes + 1,
          })}>Add a minute</button>`
      case "ready":
        return html`<p>Pickup · ${d.shelf}</p>`
      case "failed":
        return html`<p role="alert">${d.reason}</p>`
    }
  }
  const brew = () => set({ kind: "brewing", minutes: 2 })
  const ready = () => set({ kind: "ready", shelf: "B" })
  const fail = () => set({ kind: "failed", reason: "No milk" })
  return html`<div class="drink-state">${Status}</div>
    <button @click=${brew}>Brew</button>
    <button @click=${ready}>Ready</button>
    <button @click=${fail}>Fail</button>`
}

export function templateReuse() {
  const [minutes, set] = signal(2)
  const [ready, finish] = signal(false)

  function Station(mode: "replace" | "reuse") {
    const Ticket = (n: number) => html`<span>${n} min</span>
      <input aria-label=${mode} placeholder="Write a note">`
    function Fresh(n: number) {
      const input = document.createElement("input")
      input.placeholder = "Write a note"
      input.setAttribute("aria-label", mode)
      return html`<span>${n} min</span> ${input}`
    }
    const view = () => {
      if (ready()) return html`<p>Ready for pickup</p>`
      return mode === "reuse" ? Ticket(minutes()) : Fresh(minutes())
    }
    return html`<div class="identity-test">
      <b>${mode === "reuse" ? "Reuse template" : "Replace DOM"}</b>
      ${view}
    </div>`
  }

  return html`${Station("replace")}${Station("reuse")}
    <button disabled=${ready}
      @click=${() => set(minutes() + 1)}>Add a minute</button>
    <button @click=${() => finish(!ready())}>
      ${() => ready() ? "Brew again" : "Mark ready"}
    </button>`
}

export function positionTrap() {
  const [names, set] = signal(["Ana", "Bo"])
  const rows = () => names().map(name =>
    html`<label>${name}
      <input placeholder="Drink">
    </label>`
  )
  const reverse = () => set([...names()].reverse())
  return html`<div class="order-rows">${rows}</div>
    <button @click=${reverse}>Reverse queue</button>`
}

export function live() {
  const [n, set] = signal(1)
  return html`<p>At setup · ${n()}</p>
    <p>Live · ${n}</p>
    <button @click=${() => set(n() + 1)}>Next ticket</button>`
}

export function property() {
  const [hot, set] = signal(true)
  return html`<input type="checkbox" .checked=${hot}
      disabled aria-label="Hot">
    <button @click=${() => set(!hot())}>Toggle hot</button>`
}

export function slots() {
  const [n, set] = signal(1)
  const Ticket = (
    title: string, slots: { body: () => View }
  ) => html`<b>${title}</b> ${slots.body()}`
  return Ticket("Pickup", {
    body: () => html`<button @click=${() => set(n() + 1)}>
      Call ticket ${n}
    </button>`,
  })
}

export function stableCondition() {
  const [cups, set] = signal(1)
  const visible = computed(() => cups() > 0)
  function Editor() {
    const [note, edit] = signal("")
    return html`<input aria-label="Order note" placeholder="Order note"
      ${bind(note, edit)}>`
  }
  return html`<p>Cups · ${cups}</p>
    <button @click=${() => set.update(n => n + 1)}>Add cup</button>
    <button @click=${() => set(0)}>Empty</button>
    ${() => visible() ? Editor() : null}`
}

export function orderMatch() {
  type Order =
    | { kind: "brewing", minutes: number }
    | { kind: "ready", shelf: string }
    | { kind: "failed", reason: string }

  const [order, set] = signal<Order>({ kind: "brewing", minutes: 2 })
  const status = match(order, {
    brewing: read => html`
      <p>Ready in ${() => read().minutes} min</p>
      <input placeholder="Barista note" aria-label="Barista note">
      <button @click=${() => set({
        kind: "brewing", minutes: read().minutes + 1,
      })}>Add a minute</button>`,
    ready: read => html`<p>Pick up at ${() => read().shelf}</p>`,
    failed: read => html`<p>${() => read().reason}</p>`,
  })

  const brew = () => set({ kind: "brewing", minutes: 2 })
  const ready = () => set({ kind: "ready", shelf: "Shelf B" })
  const fail = () => set({ kind: "failed", reason: "Out of milk" })
  return html`<div>${status}</div>
    <button @click=${brew}>Brew</button>
    <button @click=${ready}>Ready</button>
    <button @click=${fail}>Fail</button>`
}

export function reorder() {
  const [orders, set] = signal(["Ana", "Bo"])
  const reverse = () => set([...orders()].reverse())
  return html`${each(orders, name => name, (name, index) =>
    html`<label>${() => index() + 1}. ${name}
      <input placeholder="Drink">
    </label>`
  )}
  <button @click=${reverse}>Reverse queue</button>`
}

export function compareLists() {
  // These names are unique and stable. Use IDs for real orders.
  const [queue, set] = signal(["Ana", "Bo", "Cy"])
  const reverse = () => set([...queue()].reverse())
  const serve = () => set(queue().slice(1))

  function List(keyed: boolean) {
    const [starts, start] = signal(0)
    const [stops, stop] = signal(0)

    function Row(name: string) {
      start.update(n => n + 1)
      onCleanup(() => stop.update(n => n + 1))
      const [cups, add] = signal(0)
      return html`<div class="cup-row">
        <label>${name}<input placeholder="Note"></label>
        <button @click=${() => add(cups() + 1)}>
          + Cup · ${cups}
        </button>
      </div>`
    }

    const rows = keyed
      ? each(queue, name => name, read => Row(read()))
      : () => queue().map(Row)

    return html`<div class="cup-list">
      <b>${keyed ? "each" : ".map()"}</b>
      <small>${starts} setups · ${stops} cleanups</small>
      ${rows}
    </div>`
  }

  return html`
    <button @click=${reverse}
      disabled=${() => queue().length < 2}>Reverse</button>
    <button @click=${serve}
      disabled=${() => queue().length < 2}>Serve first</button>
    ${List(false)}
    ${List(true)}`
}

export function rowMoves() {
  const [order, set] = signal(["A", "B", "C", "D", "E", "F"])
  const [optimal, report] = signal(0)
  const [simple, count] = signal(0)
  const strip = document.createElement("div")
  strip.className = "move-strip"
  const nodes = new Map(order().map(id => {
    const tile = document.createElement("span")
    tile.textContent = id
    strip.append(tile)
    return [id, tile] as const
  }))

  // Both lists reuse rows. This one only checks the next neighbor.
  function reorder(next: string[]) {
    let cursor: Node | null = null
    let moves = 0
    for (const id of next.toReversed()) {
      const tile = nodes.get(id)!
      if (tile.nextSibling !== cursor) {
        strip.insertBefore(tile, cursor)
        moves++
      }
      cursor = tile
    }
    count(moves)
    set(next)
  }

  return html`
    <b>Backward scan · ${simple} moved</b>
    ${strip}
    <b>each · ${optimal} moved</b>
    <div class="move-strip">
      ${each(order, id => id, id => html`<span>${id}</span>`, report)}
    </div>
    <button @click=${() => reorder([
      order().at(-1)!, ...order().slice(0, -1)
    ])}>Last to first</button>
    <button @click=${() => reorder([
      ...order().slice(1), order()[0]
    ])}>First to last</button>
    <button @click=${() => reorder(order().toReversed())}>Reverse</button>`
}

export function tickets() {
  const [ids, set] = signal([1, 2])
  let next = 3
  return html`<button @click=${() => set([...ids(), next++])}>
    New ticket
  </button>
  ${each(ids, id => id, id => html`
    <button @click=${() => set(ids().filter(x => x !== id()))}>
      Serve ${id}
    </button>`)}`
}

export function measure() {
  const [open, set] = signal(false)
  function Ticket() {
    const [size, show] = signal(0)
    const card = document.createElement("div")
    card.textContent = "Pickup ticket"
    onMount(() => show(card.offsetWidth))
    return html`${card}<p>Mounted at ${size}px wide</p>`
  }
  return html`<button @click=${() => set(!open())}>
    ${() => open() ? "Close" : "Mount ticket"}
  </button>${() => open() ? Ticket() : null}`
}

export function mountTiming() {
  const [open, set] = signal(false)
  const [early, logEffect] = signal("—")
  const [queued, logTask] = signal("—")
  const [guarded, logGuard] = signal("—")
  const [mounted, logMount] = signal("—")

  function Ticket() {
    const card = document.createElement("div")
    card.textContent = "Pickup ticket"
    const read = () => card.isConnected
      ? card.offsetWidth + " px" : "Detached"

    effect(() => logEffect(read()))
    queueMicrotask(() => logTask(read()))
    let active = true
    onCleanup(() => { active = false })
    queueMicrotask(() => { if (active) logGuard(read()) })

    onMount(() => logMount(read()))
    return card
  }

  function run(cancel: boolean) {
    set(false)
    logGuard("Skipped")
    logMount("Skipped")
    set(true)
    if (cancel) set(false)
  }

  return html`
    <button @click=${() => run(false)}>Mount</button>
    <button @click=${() => run(true)}>Mount then remove</button>
    <div class="readouts">
      <p>effect <b>${early}</b></p>
      <p>queueMicrotask <b>${queued}</b></p>
      <p>Guarded task <b>${guarded}</b></p>
      <p>onMount <b>${mounted}</b></p>
    </div>
    ${() => open() ? Ticket() : null}`
}

export function stampComparison() {
  const [ticket, issue] = signal(1)
  const [bar, switchBar] = signal("Bar")
  const [live, display] = signal("")
  const [stamp, print] = signal("No new ticket")
  const label = (id: number) => "#" + id + " · " + bar()

  effect(() => display(label(ticket())))
  onUpdate(ticket, id => print(label(id)))

  return html`
    <button @click=${() => issue.update(n => n + 1)}>Issue ticket</button>
    <button @click=${() => switchBar(
      bar() === "Bar" ? "Patio" : "Bar"
    )}>Switch station</button>
    <div class="readouts">
      <p>effect <b>${live}</b></p>
      <p>onUpdate <b>${stamp}</b></p>
    </div>`
}

export function pendingTicket() {
  const [station, setStation] = signal("Bar")
  const [issued, setIssued] = signal<{ id: number, station: string } | null>(null)
  const ticket = () => issued()?.id ?? 0
  const [guarded, setGuarded] = signal("Idle")
  const [captured, setCaptured] = signal("Idle")
  const [watched, setWatched] = signal("Idle")

  function issue() {
    setIssued({ id: ticket() + 1, station: station() })
  }

  function start(id: number, place: string, log: (text: string) => void) {
    const label = "#" + id + " · " + place
    log("Queued " + label)
    return () => log("Cancelled " + label)
  }

  let last = 0
  effect(() => {
    const id = ticket()
    if (id === last) return
    last = id
    return start(id, station(), setGuarded)
  })

  effect(() => {
    const order = issued()
    if (order) return start(order.id, order.station, setCaptured)
  })

  onUpdate(ticket, id => start(id, station(), setWatched))

  return html`
    <p>Current station · ${station}</p>
    <button @click=${issue}>Issue ticket</button>
    <button @click=${() => setStation(
      station() === "Bar" ? "Patio" : "Bar"
    )}>Switch station</button>
    <div class="readouts">
      <p>Guarded effect <b>${guarded}</b></p>
      <p>Snapshot + effect <b>${captured}</b></p>
      <p>onUpdate <b>${watched}</b></p>
    </div>`
}

export function elementCallback() {
  function afterInsert<T extends Element>(
    setup: (node: T) => void | (() => void)
  ) {
    const target = { current: null as T | null }
    onMount(() => {
      if (target.current) return setup(target.current)
    })
    return target
  }

  const [open, set] = signal(false)
  const [seconds, tick] = signal(0)
  function Editor() {
    const start = afterInsert<HTMLInputElement>(field => {
      field.focus()
      const id = setInterval(() => tick.update(n => n + 1), 1000)
      return () => clearInterval(id)
    })
    return html`<input ref=${start} aria-label="Draft" placeholder="Note">`
  }
  return html`<p>Editing time · ${seconds}s</p>
    <button @click=${() => set(!open())}>
      ${() => open() ? "Close" : "Edit"}
    </button>
    ${() => open() ? Editor() : null}`
}

export function previous() {
  const [qty, set] = signal(1)
  const [message, show] = signal("No edits yet")
  onUpdate(qty, (now, before) => {
    show("Changed from " + before + " to " + now)
  })
  return html`<p>${message}</p>
    <button @click=${() => set(qty() + 1)}>Add a cup</button>`
}

export function compareClasses() {
  const [paid, pay] = signal(false)
  const [rush, flag] = signal(false)
  const [iced, chill] = signal(false)

  const helper = classes("drink-tag", { paid, rush, iced })
  const plain = () => [
    "drink-tag", paid() && "paid",
    rush() && "rush", iced() && "iced",
  ].filter(Boolean).join(" ")

  return html`
    <button aria-pressed=${paid} @click=${() => pay(!paid())}>Paid</button>
    <button aria-pressed=${rush} @click=${() => flag(!rush())}>Rush</button>
    <button aria-pressed=${iced} @click=${() => chill(!iced())}>Iced</button>
    <p class=${helper}>classes · ${helper}</p>
    <p class=${plain}>Array · ${plain}</p>`
}

export function cssTheme() {
  const [night, toggle] = signal(false)
  const [special, mark] = signal(false)
  const ink = () => night() ? "#6743a1" : "#126348"
  const override = () => special() ? "#a24021" : null

  const theme = inline({ "--ticket-ink": ink })
  const annex = inline({ "--ticket-ink": override })
  return html`<div ${theme}>
    <style>
      .pickup-label {
        display: inline-block; background: var(--ticket-ink);
        color: white; border-radius: 8px; padding: 6px 12px;
      }
    </style>
    <p><span class="pickup-label">Main</span>
      <span class="pickup-label" ${annex}>Annex</span>
    </p>
    <button @click=${() => toggle(!night())}>Switch theme</button>
    <button @click=${() => mark(!special())}>
      ${() => special() ? "Inherit theme" : "Override annex"}
    </button>
  </div>`
}

export function responsiveTicket() {
  const [narrow, toggle] = signal(false)
  const maxWidth = () => narrow() ? "154px" : null
  const frame = inline({ maxWidth })
  return html`
    <style>
      .receipt-frame { container-type: inline-size; }
      .receipt-item {
        display: flex; justify-content: space-between;
        padding: 10px; background: #edf2ee; border-radius: 8px;
      }
      @container (max-width: 200px) {
        .receipt-item { flex-direction: column; }
      }
    </style>
    <div class="receipt-frame" ${frame}>
      <div class="receipt-item"><b>Honey latte</b><span>$5.00</span></div>
    </div>
    <button @click=${() => toggle(!narrow())}>
      ${() => narrow() ? "Widen ticket" : "Narrow ticket"}
    </button>`
}

export function reactiveCss() {
  const [orders, set] = signal([1, 2])

  function Ticket(id: number) {
    const [amount, change] = signal(id === 1 ? 0.25 : 0.75)
    const [urgent, toggle] = signal(false)
    const ink = () => urgent() ? "#b54724" : "teal"
    const direct = inline({
      backgroundColor: ink,
      transform: () => "scaleX(" + amount() + ")",
    })
    const tagged = css`
      & > i {
        color: ${ink};
        background-color: currentColor;
        transform: scaleX(${amount});
      }
      &:hover > i { outline: 2px solid currentColor; }
    `

    return html`<div>
      <button @click=${() => change(amount() % 1 + 0.25)}>
        Advance #${id} · ${() => amount() * 100}%
      </button>
      <button aria-pressed=${urgent} @click=${() => toggle(!urgent())}>
        ${() => urgent() ? "Normal" : "Urgent"}
      </button>
      <p>inline()</p><div class="recipe-track"><i ${direct}></i></div>
      <p>css tag</p><div class="recipe-track" ${tagged}><i></i></div>
    </div>`
  }

  return html`<div>
    <style>
      .recipe-track { background:#edf2ee; margin-bottom:12px }
      .recipe-track > i { display:block; height:12px; transform-origin:left }
    </style>
    <button @click=${() => set(orders().length ? orders().slice(1) : [1, 2])}>
      ${() => orders().length ? "Remove first" : "Restore orders"}
    </button>
    ${each(orders, id => id, read => Ticket(read()))}
  </div>`
}

export function scopedRules() {
  const [ids, set] = signal([1, 2])

  function Order(id: number) {
    const [progress, change] = signal(id === 1 ? 25 : 75)
    const local = css`
      display: block;
      background: #edf2ee;
      border-radius: 6px;
      & > i {
        display: block;
        width: ${() => progress() + "%"};
        height: 10px;
        background: teal;
        border-radius: inherit;
      }
    `
    const fill = inline({ "--done": () => progress() + "%" })
    return html`<div>
      <button @click=${() => change(progress() % 100 + 25)}>
        Advance #${id} · ${progress}%
      </button>
      <p>Stylesheet</p>
      <span class="recipe-meter" ${fill}><i></i></span>
      <p>Native @scope</p>
      <span class="meter" ${fill}><i></i></span>
      <p>Reactive CSS tag</p>
      <span ${local}><i></i></span>
    </div>`
  }

  return html`<div>
    <style>
      @scope {
        .meter { display:block; background:#edf2ee; border-radius:6px }
        .meter > i {
          display:block; width:var(--done); height:10px;
          background:teal; border-radius:inherit;
        }
      }
      .recipe-meter { display:block; background:#edf2ee; border-radius:6px }
      .recipe-meter > i {
        display:block; width:var(--done); height:10px;
        background:teal; border-radius:inherit;
      }
    </style>
    <button @click=${() => set(ids().length ? ids().slice(1) : [1, 2])}>
      ${() => ids().length ? "Remove first" : "Restore orders"}
    </button>
    ${each(ids, id => id, read => Order(read()))}
  </div>`
}

export function progressStyles() {
  const [fraction, set] = signal(0.25)
  const transform = () => "scaleX(" + fraction() + ")"
  const direct = inline({ transform })
  const variable = inline({ "--progress": fraction })
  const Track = (label: string, bar: View) => html`
    <p>${label}</p><div class="pour-track">${bar}</div>`
  function outline(e: Event) {
    if (!(e.currentTarget instanceof HTMLElement)) return
    const bars = e.currentTarget.parentElement!.querySelectorAll("i")
    for (const bar of bars) bar.style.outline = "2px solid coral"
  }

  return html`<div>
    <style>
      .pour-track i {
        display:block; height:12px; background:teal;
        transform-origin:left; transform:scaleX(var(--progress, 1));
      }
    </style>
    <button @click=${outline}>Add outlines</button>
    <button @click=${() => set(fraction() % 1 + 0.25)}>Advance</button>
    ${Track("inline()", html`<i ${direct}></i>`)}
    ${Track("String", html`<i style=${() => "transform:" + transform()}></i>`)}
    ${Track("CSS variable", html`<i style=${() => "--progress:" + fraction()}></i>`)}
    ${Track("CSS variable via inline()", html`<i ${variable}></i>`)}
    ${Track("String tag · baseline", html`<i style=${inlineCss`transform: scaleX(${fraction})`}></i>`)}
  </div>`
}

export function compareStyles() {
  const [level, set] = signal(25)
  const width = () => level() + "%"
  const properties = { width, height: "16px", background: "teal" }
  const barStyle = inline(properties)
  const styleText = () => "height:16px;background:teal;width:" + width()
  const a = { current: null as HTMLDivElement | null }
  const b = { current: null as HTMLDivElement | null }

  // Another script decorates the bars independently.
  function decorate() {
    for (const bar of [a.current, b.current]) {
      if (bar) bar.style.outline = "3px solid coral"
    }
  }

  return html`
    <button @click=${decorate}>Add outlines</button>
    <button @click=${() => set(level() % 100 + 25)}>Pour</button>
    <p>inline · ${width}</p>
    <div class="pour-track">
      <div ref=${a} ${barStyle}></div>
    </div>
    <p>Style string · ${width}</p>
    <div class="pour-track">
      <div ref=${b} style=${styleText}></div>
    </div>`
}

export function keyboardSave() {
  const [saved, save] = signal("—")
  function key(e: Event) {
    if (!(e instanceof KeyboardEvent) || e.isComposing) return
    if (!(e.currentTarget instanceof HTMLInputElement)) return
    if (e.key === "Enter") save(e.currentTarget.value)
    if (e.key === "Escape") e.currentTarget.value = ""
  }
  return html`
    <label>Drink <input @keydown=${key} value="Mocha"></label>
    <p>Saved · ${saved}</p>`
}

export function compareBinding() {
  const [cups, set] = signal(2)
  const limit = (n: number) => Math.max(1, Math.min(6, Math.round(n)))
  const quantity = bind(cups, set, { normalize: limit })

  function commit(e: Event) {
    const input = e.currentTarget
    if (!(input instanceof HTMLInputElement)) return
    const n = input.valueAsNumber
    if (!Number.isNaN(n)) set(limit(n))
    // Restore even if the confirmed value stayed the same.
    input.value = String(cups())
  }
  function enter(e: Event) {
    if (e instanceof KeyboardEvent && e.key === "Enter"
      && e.currentTarget instanceof HTMLInputElement) {
      e.currentTarget.blur()
    }
  }

  return html`
    <label>bind <input type="number" ${quantity}></label>
    <label>Manual <input type="number"
      .value=${cups} @change=${commit} @keydown=${enter}></label>
    <p>Confirmed · ${cups} ${() => cups() === 1 ? "cup" : "cups"}</p>
    <button @click=${() => set(2)}>Reset to 2</button>`
}

export function listen() {
  const [name, set] = signal("")
  function type(event: Event) {
    if (event.currentTarget instanceof HTMLInputElement)
      set(event.currentTarget.value.toUpperCase())
  }
  return html`<label>Name <input @input=${type}></label>
    <p>Ticket · ${name}</p>`
}

export function check() {
  const [oat, set] = signal(false)
  return html`<label>
    <input type="checkbox" ${bind(oat, set)}>
    Oat milk
  </label><strong>${() => oat() ? "$5" : "$4"}</strong>`
}

export function number() {
  const [n, set] = signal(2)
  const quantity = bind(n, set, {
    normalize: n => Math.max(1, Math.min(6, Math.round(n))),
  })
  return html`<label>Cups
    <input type="number" ${quantity}>
  </label><p>Confirmed · ${n}</p>`
}

export function shareState() {
  const [open, toggle] = signal(false)
  const [location, move] = signal("Bar")
  type Station = () => string

  // Pass the dependency through the panel.
  function Ticket(read: Station) {
    return html`<b>${read}</b>`
  }
  function Panel(read: Station) {
    return html`<p>Pickup ${() => open() ? Ticket(read) : "—"}</p>`
  }

  // Pass ready-to-use content through ordinary layout functions.
  function Wrapper(content: () => View) {
    return html`<div>${content()}</div>`
  }
  function Slot(content: () => View) {
    return html`<p>Pickup ${() => open() ? content() : "—"}</p>`
  }
  function Counter(read: Station) {
    return Wrapper(() => Slot(() => Ticket(read)))
  }

  const patio = () => "Patio"
  return html`
    <button @click=${() => toggle(!open())}>
      ${() => open() ? "Hide tickets" : "Show tickets"}
    </button>
    <button @click=${() => move(location() === "Bar" ? "Window" : "Bar")}>
      Move pickup
    </button>
    <b>Arguments</b>
    <div class="readouts">${Panel(location)}${Panel(patio)}</div>
    <b>Closure</b>
    <div class="readouts">${Counter(location)}${Counter(patio)}</div>
  `
}

export function nestedStations() {
  const [main, move] = signal("Bar")
  const [override, change] = signal(true)
  const [ids, add] = signal([1])
  const inner = () => override() ? "Patio" : main()

  function List(station: () => string) {
    return each(ids, id => id, read => html`
      <p>#${read} · ${station}
        <input aria-label="Ticket note" placeholder="Note">
      </p>`)
  }

  return html`
    <button @click=${() => add.update(xs => [...xs, xs.length + 1])}>Add ticket</button>
    <button @click=${() => move(main() === "Bar" ? "Window" : "Bar")}>Move bar</button>
    <button @click=${() => change(!override())}>
      ${() => override() ? "Inherit bar" : "Use patio"}
    </button>
    <div class="readouts"><b>Main</b>${List(main)}</div>
    <div class="readouts"><b>Annex</b>${List(inner)}</div>`
}

export function bulkSelect() {
  const drinks = ["Tea", "Chai", "Latte"]
  const [picked, set] = signal<string[]>([])
  const all = () => picked().length === drinks.length
  const some = () => picked().length > 0 && !all()

  function Option(name: string) {
    const checked = () => picked().includes(name)
    function toggle() {
      set(checked() ? picked().filter(x => x !== name) : [...picked(), name])
    }
    return html`<label><input type="checkbox"
      .checked=${checked} @change=${toggle}> ${name}</label>`
  }

  return html`
    <label><input type="checkbox" .checked=${all}
      .indeterminate=${some}
      @change=${() => set(all() ? [] : drinks)}> Select all</label>
    ${drinks.map(Option)}
    <p>${() => picked().length} selected</p>`
}

export function pagedOrders() {
  const orders = ["Chai", "Latte", "Water", "Tea", "Mocha"]
  const [page, go] = signal(1)
  const size = 2
  const last = Math.ceil(orders.length / size)
  const visible = computed(() => {
    const start = (page() - 1) * size
    return orders.slice(start, start + size)
  })

  return html`
    <p>${() => visible().join(" · ")}</p>
    <button disabled=${() => page() === 1}
      @click=${() => go(page() - 1)}>Previous</button>
    <button disabled=${() => page() === last}
      @click=${() => go(page() + 1)}>Next</button>
    <p>Page ${page} of ${last}</p>`
}

export function editDraft() {
  const [name, save] = signal("Ana")
  const [draft, edit] = signal(name())
  const dirty = () => name() !== draft()
  function commit() {
    const next = draft().trim()
    save(next)
    edit(next)
  }

  return html`
    <p>Ticket · ${name}</p>
    <label>Pickup name <input ${bind(draft, edit)}></label>
    <button disabled=${() => !dirty() || !draft().trim()}
      @click=${commit}>Save</button>
    <button disabled=${() => !dirty()}
      @click=${() => edit(name())}>Discard</button>
    <p>${() => dirty() ? "Unsaved changes" : "Saved"}</p>`
}

export function temporaryNotice() {
  const [notice, show] = signal<{ text: string } | null>(null)
  effect(() => {
    if (!notice()) return
    const timer = setTimeout(() => show(null), 2500)
    return () => clearTimeout(timer)
  })

  return html`
    <button @click=${() => show({ text: "Order saved" })}>Save order</button>
    <button @click=${() => show({ text: "Order sent" })}>Send order</button>
    <p role="status">${() => notice()?.text}</p>`
}

export function sortOrders() {
  const [ascending, set] = signal(true)
  const orders = [{ id: 1, cups: 3 }, { id: 2, cups: 1 }, { id: 3, cups: 2 }]
  const sorted = computed(() => {
    const direction = ascending() ? 1 : -1
    return [...orders].sort((a, b) => direction * (a.cups - b.cups))
  })

  return html`
    <button @click=${() => set(!ascending())}>
      ${() => ascending() ? "Largest first" : "Smallest first"}
    </button>
    ${each(sorted, order => order.id, read => html`
      <label>#${() => read().id} · ${() => read().cups} cups
        <input placeholder="Order note">
      </label>`)}`
}

export function teaStock() {
  const [tea, addTea] = signal(3)
  const [milk, addMilk] = signal(5)
  const [log, show] = signal("")
  let runs = 0
  effect(() => show("Tea · " + tea() + " / run " + ++runs))
  return html`<p>${log}</p>
    <button @click=${() => addMilk.update(n => n + 1)}>Milk · ${milk}</button>
    <button @click=${() => addTea.update(n => n + 1)}>Add tea</button>`
}

export function stockSignals() {
  const ids = Array.from({ length: 100 }, (_, i) => i)
  const [stock, set] = signal(new Map(ids.map(id => [id, 0])))
  const cells = ids.map(() => signal(0))

  // One observer per product in each version.
  function watch(name: string, read: (id: number) => number, memo = false) {
    let reads = 0, runs = 0
    for (const id of ids) {
      const lookup = () => { reads++; return read(id) }
      const value = memo ? computed(lookup) : lookup
      effect(() => { value(); runs++ })
    }
    reads = runs = 0
    const [counts, show] = signal("—")
    return {
      row: html`<p>${name}<b>${counts}</b></p>`,
      report() {
        show(reads + " / " + runs)
        reads = runs = 0
      },
    }
  }
  const tests = [
    watch("Map signal", id => stock().get(id)!),
    watch("+ computed", id => stock().get(id)!, true),
    watch("Signal per key", id => cells[id][0]()),
  ]

  function restock(n: number) {
    const next = new Map(stock())
    for (let id = 0; id < n; id++) {
      const qty = next.get(id)! + 1
      next.set(id, qty)
      cells[id][1](qty)
    }
    set(next)
    for (const test of tests) test.report()
  }

  return html`
    <b>100 products · restock how many?</b>
    ${[1, 10, 100].map(n =>
      html`<button @click=${() => restock(n)}>${n}</button>`)}
    <p>Lookups / effect runs per click</p>
    <div class="readouts">${tests.map(test => test.row)}</div>`
}

export function cartSignals() {
  function product(name: string) {
    const [qty, set] = signal(1)
    return { name, qty, add: () => set.update(n => n + 1) }
  }

  const [cart, setCart] = signal([product("Tea")])
  const total = () => cart().reduce((sum, item) => sum + item.qty(), 0)
  const toggleCake = () => setCart.update(items =>
    items.length === 1 ? [...items, product("Cake")] : items.slice(0, 1)
  )

  return html`<p>Items · ${total}</p>
    ${each(cart, item => item.name, read => html`
      <button @click=${() => read().add()}>
        + ${() => read().name} · ${() => read().qty()}
      </button>`)}
    <button @click=${toggleCake}>
      ${() => cart().length === 1 ? "Add cake" : "Remove cake"}
    </button>`
}

export function checkDepartures() {
  const [walk, setWalk] = signal<"ridge" | "lake" | null>(null)
  const [offline, setOffline] = signal(false)
  const { state, retry } = latestRequest(walk, load, 350)

  function summary() {
    const result = state()
    switch (result.status) {
      case "idle": return "Choose a walk"
      case "loading": return "Checking " + walk() + "…"
      case "failed": return "Schedule unavailable"
      case "ready": return result.data + " seats across four Saturdays"
    }
  }

  return html`
    <label><input type="checkbox" ${bind(offline, setOffline)}> Simulate offline</label>
    <p role="status">${summary}</p>
    <button @click=${() => setWalk("ridge")}>Ridge</button>
    <button @click=${() => setWalk("lake")}>Lake</button>
    <button disabled=${() => walk() === null} @click=${retry}>
      ${() => state().status === "failed" ? "Retry" : "Refresh"}
    </button>
    <button disabled=${() => walk() === null} @click=${() => setWalk(null)}>Clear</button>`

  async function load(id: string, abort: AbortSignal) {
    if (offline()) throw Error("Offline")
    const response = await fetch("./samples/" + id + ".json", { signal: abort })
    if (!response.ok) throw Error("Unavailable")
    const slots: { seats: number }[] = await response.json()
    return slots.reduce((total, slot) => total + slot.seats, 0)
  }
}

export function requestLifecycle() {
  type Drink = "Latte" | "Tea"
  const [request, send] = signal<{ drink: Drink, fail?: boolean } | null>(null)
  const [status, show] = signal("Idle")

  effect(() => {
    const next = request()
    if (!next) return show("Idle")

    // One controller per run. A retry gets a fresh one.
    const controller = new AbortController()
    const abort = controller.signal
    show("Loading " + next.drink + "…")
    load(abort, next).then(
      value => { if (!abort.aborted) show(value + " ready") },
      error => { if (!abort.aborted) show(String(error)) }
    )

    // Runs before the next request and when the view disappears.
    return () => controller.abort()
  })

  return html`
    <p role="status">${status}</p>
    <button @click=${() => send({ drink: "Latte" })}>Slow latte</button>
    <button @click=${() => send({ drink: "Tea" })}>Fast tea</button>
    <button @click=${() => send({ drink: "Tea", fail: true })}>Fail</button>
    <button @click=${() => send(null)}>Cancel</button>`

  // Guide helper
  function load(abort: AbortSignal, order: { drink: Drink, fail?: boolean }) {
    return new Promise<Drink>((resolve, reject) => {
      const timer = setTimeout(() => {
        if (order.fail) reject(Error("Offline"))
        else resolve(order.drink)
      }, order.drink === "Latte" ? 1800 : 350)
      abort.addEventListener("abort", () => {
        clearTimeout(timer)
        reject(abort.reason)
      }, { once: true })
    })
  }
}

export function lateReply() {
  const [request, send] = signal<Promise<string> | null>(null)
  const [plain, show] = signal("Idle")
  const [guarded, save] = signal("Idle")

  effect(() => {
    const reply = request()
    if (!reply) return
    let active = true
    reply.then(value => {
      show(value) // Deliberately accepts stale replies.
      if (active) save(value)
    })
    return () => { active = false }
  })

  // The old request can finish even after a newer one starts.
  const [waiting, set] = signal(false)
  let finish: () => void
  function start() {
    const latte = Promise.withResolvers<string>()
    send(latte.promise)
    send(Promise.resolve("Tea"))
    finish = () => { latte.resolve("Latte"); set(false) }
    set(true)
  }

  return html`
    <button disabled=${waiting} @click=${start}>Latte, then tea</button>
    <button disabled=${() => !waiting} @click=${() => finish()}>
      Deliver late latte
    </button>
    <div class="readouts">
      <p>Unguarded <b>${plain}</b></p>
      <p>With cleanup <b>${guarded}</b></p>
    </div>`
}

export function compareQueryParam() {
  // Independent parameters let you test each version with Back.
  const pickup = queryParam("pickup", ["Bar", "Patio"])

  function read() {
    const url = new URL(location.href)
    return url.searchParams.get("manual") === "Patio" ? "Patio" : "Bar"
  }
  const [manual, set] = signal(read())
  const sync = () => set(read())
  window.addEventListener("popstate", sync)
  onCleanup(() => window.removeEventListener("popstate", sync))

  function go(value: "Bar" | "Patio") {
    const url = new URL(location.href)
    if (value === "Bar") url.searchParams.delete("manual")
    else url.searchParams.set("manual", value)
    if (url.href !== location.href) history.pushState(history.state, "", url)
    sync()
  }

  const next = (value: string) => value === "Bar" ? "Patio" : "Bar"
  return html`
    <button @click=${() => pickup.go(next(pickup.current()))}>Toggle queryParam</button>
    <button @click=${() => go(next(manual()))}>Toggle manual</button>
    <div class="readouts">
      <p>queryParam · pickup <b>${pickup.current}</b></p>
      <p>History · manual <b>${manual}</b></p>
    </div>`
}

export function compareBoundary() {
  const [online, set] = signal(true)
  function print() {
    if (!online()) throw Error("Printer offline")
    return "Ready"
  }

  // Catch this specific failure on every read.
  function status() {
    try { return print() }
    catch (error) { return String(error) }
  }

  // A failed read disposes the whole printer view.
  function Printer() {
    return html`<input aria-label="Boundary draft" placeholder="Note">
      <p>${print}</p>`
  }

  return html`
    <button @click=${() => set(!online())}>
      ${() => online() ? "Disconnect" : "Reconnect"}
    </button>
    <div class="order-rows">
      <b>Local catch</b>
      <input aria-label="Local draft" placeholder="Note">
      <p>${status}</p>
    </div>
    <div class="order-rows">
      <b>Boundary</b>
      ${boundary(Printer, (error, retry) => html`
        <p>${String(error)}</p>
        <button @click=${retry}>Retry</button>`)}
    </div>`
}

export function notificationShelf() {
  const shelf = document.createElement("aside")
  shelf.append("Orders")

  function AlertButton(drink: string) {
    const [active, set] = signal(false)
    effect(() => {
      if (!active()) return
      const host = document.createElement("div")
      const dispose = render(host, () => html`<p>${drink} ready</p>`)
      shelf.append(host)
      return () => {
        dispose()
        host.remove()
      }
    })
    return html`<button @click=${() => set(!active())}>
      ${() => active() ? "Clear " : "Add "}${drink}
    </button>`
  }

  return html`${AlertButton("Tea")}${AlertButton("Latte")}${shelf}`
}

export function svgFragments() {
  const [high, set] = signal(false)
  const line = () => high() ? "M0 30 L35 4 L70 22" : "M0 30 L35 24 L70 22"
  const fragment = svg`<path d=${line} />`

  // A separate HTML literal parses this path outside an SVG.
  const misplaced = html`<path d="M0 30 L35 24 L70 22"></path>`
  function Chart(content: View) {
    return html`<svg viewBox="0 0 70 34" width="104"
      fill="none" stroke="teal" stroke-width="3">${content}</svg>`
  }
  return html`
    <button @click=${() => set(!high())}>Toggle peak</button>
    <div class="readouts">
      <p>One HTML literal
        <svg viewBox="0 0 70 34" width="104"
          fill="none" stroke="teal" stroke-width="3">
          <path d="M0 30 L35 24 L70 22"></path>
        </svg>
      </p>
      <p>HTML fragment · blank ${Chart(misplaced)}</p>
      <p>SVG fragment ${Chart(fragment)}</p>
    </div>`
}

export function svgTemplates() {
  const [radius, set] = signal(10)
  const ring = svg`<svg viewBox="0 0 80 60" width="104">
    <circle cx="40" cy="30" r=${radius} fill="teal" />
  </svg>`
  return html`
    <button @click=${() => set(radius() === 25 ? 10 : radius() + 5)}>
      Grow · ${radius}
    </button>
    <div class="readouts">
      <p>svg tag ${ring}</p>
      <p>html + CSS
        <svg viewBox="0 0 80 60" width="104">
          <circle cx="40" cy="30" fill="teal"
            style=${() => "r:" + radius() + "px"} />
        </svg>
      </p>
    </div>`
}

export function spark() {
  const [high, set] = signal(false)
  const points = () => high() ? "0,36 40,6 80,20" : "0,36 40,30 80,20"
  const graph = svg`<svg viewBox="0 0 80 40" width="160">
    <polyline points=${points} fill="none" stroke="teal" stroke-width="3" />
  </svg>`
  return html`${graph}
  <button @click=${() => set(!high())}>Toggle rush</button>`
}
