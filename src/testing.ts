import { render, type View } from "./template"
import { effect, mount, withProfiling } from "./framework"

export function profiledMount(setup: () => void) {
  return withProfiling(() => mount(setup))
}

// Isolate real DOM bindings in a hidden browser fixture. Always tear down,
// including when an assertion or the component itself throws.
export async function testView(setup: () => View, test: (view: Fixture) => void | Promise<void>) {
  const root = document.createElement("div")
  root.hidden = true
  document.body.append(root)
  let dispose: (() => void) | undefined
  const get = (selector: string) => {
    const node = root.querySelector<HTMLElement>(selector)
    if (!node) throw Error("Missing element " + selector)
    return node
  }
  try {
    dispose = withProfiling(() => render(root, setup))
    await Promise.resolve()
    await test({
      get,
      click: selector => get(selector).click(),
      input(selector, value) {
        const node = get(selector)
        if (!(node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement))
          throw Error("Expected a form field")
        if (typeof value === "boolean") {
          if (!(node instanceof HTMLInputElement && node.type === "checkbox")) throw Error("Expected checkbox")
          node.checked = value
        } else node.value = value
        const change = node instanceof HTMLSelectElement || ["number", "checkbox"].includes(node.type)
        node.dispatchEvent(new Event(change ? "change" : "input", {bubbles:true}))
      },
      fire: (selector, event) => get(selector).dispatchEvent(event),
      tick: () => new Promise<void>(resolve => queueMicrotask(resolve)),
    })
  } finally {
    try { dispose?.() } finally { root.remove() }
  }
}

type Fixture = {
  get(selector: string): HTMLElement
  click(selector: string): void
  input(selector: string, value: string | boolean): void
  fire(selector: string, event: Event): boolean
  tick(): Promise<void>
}

export function recordEffect<T>(read: () => T) {
  const values: T[] = []
  const stop = mount(() => effect(() => { values.push(read()) }, "Test observer"))
  return { values, stop }
}
