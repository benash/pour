import { signal, html, each, batch, effect, onMount, bind, css, inline, svg, boundary } from "../src"

export function countCups() {
  const [count, setCount] = signal(0)
  return html`<button @click=${() => setCount(count() + 1)}>
    Cups · ${count}
  </button>`
}

export function hello() {
  const name = "Sam"
  return html`<strong>Hello, ${name}!</strong>`
}

export function groupChanges() {
  function trial() {
    const [shelf, setShelf] = signal(1)
    const [tray, setTray] = signal(0)
    const log = document.createElement("ol")
    effect(() => {
      const row = document.createElement("li")
      row.textContent = `Shelf ${shelf()} · Tray ${tray()}`
      if (shelf() + tray() === 0) row.textContent += " · Missing cup!"
      log.append(row)
    })
    function move() {
      setShelf(0)
      setTray(1)
    }
    return { move, log }
  }

  const direct = trial()
  const grouped = trial()
  const [done, finish] = signal(false)
  function transfer() {
    direct.move()
    batch(grouped.move)
    finish(true)
  }
  return html`
    <button @click=${transfer} disabled=${done}>Move one cup</button>
    <div>Without batch${direct.log}</div>
    <div>With batch${grouped.log}</div>`
}

export function addRow() {
  const [ids, setIds] = signal([1, 2])
  const add = () => setIds([...ids(), ids().length + 1])
  return html`<button @click=${add}>Add ticket</button>
    ${each(ids, id => id, id => html`<p>Ticket ${id}</p>`)}`
}

export function width() {
  const box = document.createElement("p")
  onMount(() => { box.textContent = box.offsetWidth + " px" })
  return html`${box}`
}

export function nameField() {
  const [name, setName] = signal("Sam")
  return html`<label>Name <input ${bind(name, setName)}></label>
    <p>Hello, ${name}!</p>`
}

export function greenText() {
  const label = css`color: teal; font-weight: bold;`
  return html`<p ${label}>Ready for pickup</p>`
}

export function typeSize() {
  const text = inline({ fontSize: "24px" })
  return html`<p ${text}>Order ready</p>`
}

export function circle() {
  return svg`<svg width="64" height="64" aria-label="Teal dot">
    <circle cx="32" cy="32" r="24" fill="teal" />
  </svg>`
}

export function retryButton() {
  function Printer() {
    const jam = () => { throw Error("Paper jam") }
    return html`<button @click=${jam}>Jam printer</button>`
  }
  return boundary(Printer, (error, retry) => html`
    <p>${String(error)}</p><button @click=${retry}>Retry</button>`)
}
