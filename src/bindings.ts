import { effect, onCleanup } from "./framework"

const bound = new WeakSet<Element>()

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
type Input = string | number | boolean
type Options<T> = {
  normalize?: (value: T) => T
  validate?: (value: T) => string
}

// Infer the model type from the getter. Numeric drafts commit on change.
export function bind<T extends Input>(read: () => T, write: (value: NoInfer<T>) => void, options: Options<NoInfer<T>> = {}) {
  return {
    connect(el: Element, report: (changed: boolean) => void) {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement))
        throw Error("Expected a form control")
      const field: Field = el
      const checked = field instanceof HTMLInputElement && field.type === "checkbox"
      const property = checked ? "checked" : "value"
      const numeric = field instanceof HTMLInputElement && field.type === "number"
      const expected = checked ? "boolean" : numeric ? "number" : "string"
      if ((field instanceof HTMLSelectElement && field.multiple) ||
          (field instanceof HTMLInputElement && ["radio", "file"].includes(field.type)))
        throw Error("Incompatible form binding")
      if (bound.has(field)) throw Error("Expected one bind() per form control")
      bound.add(field)
      onCleanup(() => { bound.delete(field) })
      function sync(value: T) {
        // Validate the binding’s own read without subscribing the enclosing view.
        if (typeof value !== expected) throw Error("Incompatible form binding")
        const next = checked ? value : String(value)
        const changed = Reflect.get(field, property) !== next
        if (changed) Reflect.set(field, property, next)
        if (options.validate) {
          const message = options.validate(value)
          field.setCustomValidity(message)
          field.setAttribute("aria-invalid", String(!!message))
        }
        report(changed)
      }
      effect(() => sync(read()), "Bind " + (field.dataset.slot ?? property))
      const commit = (event: Event) => {
        if (event instanceof InputEvent && event.isComposing) return
        const input = field as HTMLInputElement
        const value = (checked ? input.checked : numeric ? input.valueAsNumber : field.value) as T
        if (numeric) field.value = String(read())
        if (Number.isNaN(value)) return
        write(options.normalize ? options.normalize(value) : value)
        // A clamped or rejected edit may leave the signal unchanged.
        if (field.isConnected && !Object.is(value, read())) sync(read())
      }
      const enter = (e: Event) => { if ((e as KeyboardEvent).key === "Enter") field.blur() }
      const event = numeric || checked || field instanceof HTMLSelectElement ? "change" : "input"
      field.addEventListener(event, commit)
      if (numeric) field.addEventListener("keydown", enter)
      onCleanup(() => {
        field.removeEventListener(event, commit)
        field.removeEventListener("keydown", enter)
      })
    },
  }
}
