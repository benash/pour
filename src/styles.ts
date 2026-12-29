import { effect, onCleanup } from "./framework"

// Instances of a literal share a selector and stylesheet, never live values.
const rules = new WeakMap<TemplateStringsArray, {
  key: string, sheet: HTMLStyleElement, users: number
}>()

export function css(parts: TemplateStringsArray, ...slots: Live<string | number>[]): Inline {
  let rule = rules.get(parts)
  if (!rule) {
    const key = "data-css-" + crypto.getRandomValues(new Uint32Array(3)).join("-")
    const sheet = document.createElement("style")
    const body = parts.reduce((text, part, i) => text + "var(--" + key + "-" + (i - 1) + ")" + part)
    sheet.textContent = "[" + key + "] {" + body + "}"
    rule = { key, sheet, users: 0 }
    rules.set(parts, rule)
  }
  const entry = rule
  const vars: Record<`--${string}`, Value> = {}
  slots.forEach((slot, i) => { vars[`--${entry.key}-${i}`] = slot })
  const bindings = inline(vars)
  return {
    applyStyles(el, report, reusable) {
      onCleanup(() => {
        el.removeAttribute(entry.key)
        if (--entry.users === 0) entry.sheet.remove()
      })
      if (entry.users++ === 0) document.head.append(entry.sheet)
      el.setAttribute(entry.key, "")
      bindings.applyStyles(el, report, reusable)
    },
  }
}

type Live<T> = T | (() => T)
type Value = Live<string | number | null>
type Property = { [K in keyof CSSStyleDeclaration]: CSSStyleDeclaration[K] extends string ? K : never }[keyof CSSStyleDeclaration]

export function classes(base: string, flags: Record<string, Live<boolean>>) {
  const entries = Object.entries(flags)
  return () => {
    const names = [base]
    for (const [name, flag] of entries) {
      if (typeof flag === "function" ? flag() : flag) names.push(name)
    }
    return names.join(" ")
  }
}

type Properties = Partial<Record<Property | `--${string}`, Value>>

// Keep the binding on the prototype so spread copies only the supplied properties.
export function inline<T extends Properties>(values: T & Record<Exclude<keyof T, keyof Properties>, never>) {
  return Object.assign(new Inline(), values)
}

export class Inline {
  applyStyles(el: HTMLElement | SVGElement, report: (changed: boolean) => void, reusable = false) {
    for (const [key, value] of Object.entries(this)) {
      const name = key.startsWith("--") ? key : key.replace(/[A-Z]/g, c => "-" + c.toLowerCase())
      if (reusable) onCleanup(() => el.style.removeProperty(name))
      function write(next: string | number | null) {
        const text = String(next ?? "")
        const changed = el.style.getPropertyValue(name) !== text
        if (changed) el.style.setProperty(name, text)
        if (typeof value === "function") report(changed)
      }
      if (typeof value === "function") effect(() => write(value()), "Style " + name)
      else if (value !== undefined) write(value)
    }
  }
}
