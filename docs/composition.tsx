/** @jsxRuntime classic */
/** @jsx compose */
import { compose } from "./compose"
import { Card, Quantity, Total } from "./cardParts"
import { html, signal } from "../src"

export function functionCard() {
  const [count, set] = signal(1)
  const add = () => set(count() + 1)

  return html`
    <div class="pickup-board">
      <small>Pickup · 42</small>
      ${Card({
        title: "Honey latte",
        children: Quantity({ count, add }),
        footer: Total({ count }),
      })}
    </div>`
}

export function jsxCard() {
  const [count, set] = signal(1)
  const add = () => set(count() + 1)

  const order = (
    <Card title="Honey latte" footer={<Total count={count} />}>
      <Quantity count={count} add={add} />
    </Card>
  )

  return html`
    <div class="pickup-board">
      <small>Pickup · 42</small>
      ${order}
    </div>`
}
