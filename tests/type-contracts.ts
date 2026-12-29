// Compile-only regression checks. Each rejected call must remain a type error.
import { svg, inline, css, classes, bind, html, signal, effect, queryParam } from "../src"

import { match } from "../docs/match"

export function typeContracts() {
  const pickup = queryParam("pickup", ["Bar", "Patio"])
  pickup.go("Patio", true)
  // @ts-expect-error Only declared choices can be written to the URL.
  pickup.go("Kitchen")
  type Result = { kind: "ok", value: string } | { kind: "error", reason: string }
  const [result] = signal<Result>({ kind: "ok", value: "Tea" })
  // @ts-expect-error The error case is required.
  match(result, { ok: () => html`Done` })
  match(result, {
    ok: read => html`${() => read().value}`,
    // @ts-expect-error An error has a reason, not a value.
    error: read => html`${() => read().value}`,
  })
  const [count, set] = signal(0)
  bind(count, set)
  const circle = svg`<circle cx="2" cy="3" r=${count} />`
  svg`<svg viewBox="0 0 24 24">${circle}</svg>`
  // @ts-expect-error The SVG entry accepts a template literal.
  svg("circle", { r: count })
  // @ts-expect-error Form bindings are HTML-only.
  svg`<circle r=${bind(count, set)} />`
  set.update(previous => previous + 1)
  // @ts-expect-error Updates must return the stored type.
  set.update(previous => String(previous))
  // @ts-expect-error Async callbacks cannot register cleanup after suspension.
  effect(async () => {})
  html`<input @keydown=${e => {
    // @ts-expect-error The template does not infer KeyboardEvent from @keydown.
    if (e.key === "Enter") set(1)
    // @ts-expect-error A plain listener may be attached to any element.
    set(e.currentTarget.valueAsNumber)
  }}>`
  css`opacity: ${count}; color: ${() => "teal"};`
  // @ts-expect-error A getter must produce a string or number.
  css`opacity: ${() => false};`
  // @ts-expect-error Only an inline property can be removed with null.
  css`width: ${() => null};`
  inline({ width: () => null })
  // @ts-expect-error A property getter cannot return a boolean.
  inline({ width: () => false })

  // A tag receives TemplateStringsArray even with a const generic.
  function inspect<const T extends readonly string[]>(parts: T) { return parts }
  const parts = inspect`color: teal`
  // @ts-expect-error TypeScript widens the literal segment to string.
  const literal: "color: teal" = parts[0]

  inline({ backgroundColor: "blue", opacity: count, "--cups": count })
  const base = inline({ height: "12px", opacity: count, "--cups": count })
  const fill = inline({ ...base, width: () => "50%", height: 0 })
  const width: string = fill.width()
  const opacity: number = fill.opacity()
  const copy = { ...fill }
  // @ts-expect-error A spread copies properties, not the attachment method.
  copy.applyStyles
  // @ts-expect-error A typo next to valid properties must still fail.
  inline({ ...base, widht: "3px" })
  const mixed = { width: "25%", widht: "10%" }
  // @ts-expect-error Reject unknown keys even on an existing object.
  inline(mixed)
  // @ts-expect-error Misspelled style property.
  inline({ backgrondColor: "green" })
  // @ts-expect-error Class flags must be boolean.
  classes("button", { active: count })
  // @ts-expect-error The model is numeric.
  bind(count, (value: string) => console.log(value))
  html`<main>${() => count() ? html`<input>` : null}</main>`
  html`<ul>${() => [1, 2].map(n => html`<li>${n}</li>`)}</ul>`
  // @ts-expect-error A child getter cannot return a plain object.
  html`<p>${() => ({count: 1})}</p>`
}
