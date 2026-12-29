import {
  signal, html, css, bind, boundary, classes, computed, effect,
  onUpdate, queryParam, svg, inline, render, onCleanup,
} from "../src"

export function sharedValidation() {
  const [name, setName] = signal("")
  const [label, setLabel] = signal("")
  const error = computed(() =>
    name().trim().length < 2 ? "Enter at least two characters." : ""
  )

  return html`
    <label>Pickup name
      <input required aria-describedby="pickup-error"
        ${bind(name, setName, { validate: error })}>
    </label>
    <small id="pickup-error">${() => name() && error()}</small>
    <button disabled=${() => !!error()}
      @click=${() => setLabel(name().trim())}>Make label</button>
    <output>${label}</output>
  `
}

export function counters() {
  function till() {
    const [read, set] = signal(0)
    return { read, add: () => set.update(n => n + 1) }
  }
  const main = till()
  const [open, toggle] = signal(false)
  const patio = till()

  function Counter(name: string, { read, add }: ReturnType<typeof till>) {
    return html`<button @click=${add}>
      ${name} · ${read}
    </button>`
  }

  return html`
    <p>Main till · ${main.read} cups</p>
    ${Counter("Bar", main)} ${Counter("Window", main)}
    <hr>
    <button aria-pressed=${open} @click=${() => toggle(!open())}>
      ${() => open() ? "Close patio" : "Open patio"}
    </button>
    ${() => open() ? Counter("Patio", patio) : null}
  `
}

export function shortcuts() {
  const [note, save] = signal("No note yet")
  const [draft, edit] = signal("")
  function key(event: Event) {
    if (!(event instanceof KeyboardEvent) || event.isComposing) return
    if (event.key === "Enter") save(draft())
    if (event.key === "Escape") edit("")
  }
  return html`
    <input placeholder="Type a note and press Enter"
      aria-label="Note" ${bind(draft, edit)} @keydown=${key}>
    <button @click=${() => save(draft())}>Save</button>
    <p aria-live="polite">Saved · ${note}</p>`
}

export function recovery() {
  const [cups, add] = signal(1)
  function Printer() {
    const [jammed, jam] = signal(false)
    function receipt() {
      if (jammed()) throw Error("Paper jam")
      return "Receipt · $" + cups() * 4
    }
    return html`<p>${receipt}</p>
      <button @click=${() => jam(true)}>Jam printer</button>`
  }
  return html`
    <p>${cups} × $4 latte</p>
    <button @click=${() => add(cups()+1)}>Add a latte</button>
    <div class="printer">
      ${boundary(Printer, (error, retry) => html`
        <p role="alert">${String(error)}</p>
        <button @click=${retry}>Retry printer</button>`)}
    </div>`
}

export function liveBadge() {
  const [ready, set] = signal(false)
  const badge = css`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 20px;
    background: ${() => ready() ? "#d7efdf" : "#ede7fa"};
    &::before {
      content: "";
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: ${() => ready() ? "#087057" : "#7342a3"};
    }
  `
  return html`
    <strong ${badge}>${() => ready() ? "Ready" : "Brewing"}</strong>
    <button @click=${() => set(!ready())}>Toggle</button>`
}

export function stock() {
  const [left, set] = signal(3)
  const empty = () => left() === 0
  return html`<p>In stock · ${left}</p>
    <button disabled=${empty}
      @click=${() => set(left()-1)}>
      ${() => empty() ? "Sold out" : "Sell one"}
    </button>`
}

export function menu() {
  function Drink(name: string) {
    const [qty, set] = signal(0)
    return html`<button @click=${() => set(qty()+1)}>
      ${name} · ${qty}
    </button>`
  }
  return html`${Drink("Latte")} ${Drink("Tea")}`
}

export function greeting() {
  const [name, edit] = signal("")
  return html`<label>Pickup name
    <input ${bind(name, edit)}>
  </label>
  <p>For ${() => name() || "guest"}</p>
  <button @click=${() => edit("Sam")}>Use Sam</button>`
}

export function focus() {
  const field = { current: null as HTMLInputElement | null }
  const [open, set] = signal(true)
  const [status, show] = signal("")

  function toggle() {
    set(!open())
    show(field.current ? "Attached to a new input" : "Cleared to null")
  }

  return html`
    ${() => open() ? html`
      <input ref=${field} aria-label="Order" value="Mocha">
    ` : null}
    <button @click=${() => field.current?.select()}
      disabled=${() => !open()}>Select order</button>
    <button @click=${toggle}>
      ${() => open() ? "Remove" : "Restore"}
    </button>
    <p>${status}</p>`
}

export function shops() {
  const shop = queryParam("shop", ["Market", "Park"])
  return html`<p>Pickup · ${shop.current}</p>
    <button @click=${() => shop.go("Market")}>Market</button>
    <button @click=${() => shop.go("Park")}>Park</button>`
}

export function flags() {
  const [paid, set] = signal(false)
  return html`<p class=${classes("demo-tag", { paid })}>Latte · $4</p>
    <button @click=${() => set(!paid())}>
      ${() => paid() ? "Undo" : "Mark paid"}
    </button>`
}

export function fill() {
  const [level, set] = signal(25)
  const bar = inline({ height: "12px", borderRadius: "6px" })
  const cup = inline({ ...bar, background: "teal", width: () => level() + "%" })
  const pitcher = inline({ ...bar, background: "slateblue", width: () => (100 - level()) + "%" })

  return html`<div class="pour-example">
    <p>In cup · ${cup.width}</p>
    <div class="pour-track"><div ${cup}></div></div>
    <p>In pitcher · ${pitcher.width}</p>
    <div class="pour-track"><div ${pitcher}></div></div>
    <button @click=${() => set(level() + 25)} disabled=${() => level() === 100}>Pour</button>
    <button @click=${() => set(0)}>Reset</button>
  </div>`
}

export function snapshot() {
  const [bar, set] = signal("Bar")
  const [ticket, next] = signal(1)
  const stampFor = (id: number) => "Ticket " + id + " · " + bar()
  const [stamp, print] = signal(stampFor(ticket()))
  onUpdate(ticket, id => print(stampFor(id)))
  return html`<p>${stamp}</p>
    <button @click=${() => set(bar() === "Bar" ? "Patio" : "Bar")}>
      Station · ${bar}
    </button>
    <button @click=${() => next.update(n => n+1)}>Next ticket</button>`
}

export function equality() {
  const [cups, set] = signal(0)
  const full = computed(() => cups() >= 3)
  const [status, show] = signal("")
  let runs = 0
  effect(() => show((full() ? "Full" : "Room") + " · Runs " + ++runs))
  return html`<p>${status}</p>
    <button @click=${() => set.update(n => n+1)}>Cups · ${cups}</button>`
}

export function mounting() {
  const root = document.createElement("div")
  const stop = render(root, () => html`<p>Order mounted</p>`)
  onCleanup(stop)
  return html`${root}<button @click=${stop}>Unmount</button>`
}

export function note() {
  const [open, set] = signal(false)
  return html`<button @click=${() => set(!open())}>
      ${() => open() ? "Discard" : "Add note"}
    </button>
    ${() => open() ? html`<input aria-label="Note" placeholder="Note">` : null}`
}

export function geometry() {
  const [radius, set] = signal(8)
  const ring = svg`<circle cx="32" cy="32" r=${radius} fill="teal" />`
  const picture = svg`<svg viewBox="0 0 64 64" width="96" height="96"
    role="img" aria-label="Growing circle">${ring}</svg>`
  return html`<div>${picture}</div>
    <button @click=${() => set.update(r => r === 24 ? 8 : r+4)}>
      Radius · ${radius}
    </button>`
}
