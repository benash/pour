import { html, signal, type View } from "../src"

export function Card(props: { title: string, children: View, footer?: View }) {
  const [gift, toggle] = signal(false)
  return html`<article class="order-study">
    <header><b>${props.title}</b>
      <button @click=${() => toggle(!gift())} aria-pressed=${gift}>
        ${() => gift() ? "Gift ✓" : "Gift"}
      </button>
    </header>
    ${props.children}
    ${props.footer}
  </article>`
}

export function Quantity({ count, add }: { count: () => number, add: () => void }) {
  return html`<div><span>Cups · ${count}</span>
    <button @click=${add}>Add cup</button>
  </div>`
}

export function Total({ count }: { count: () => number }) {
  return html`<footer>Total <b>${() => "$" + count() * 4}</b></footer>`
}
