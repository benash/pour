import { scoped, guardEvent, reportBinding, effect, mount, onCleanup } from "./framework"
import type { Inline } from "./styles"
import type { bind } from "./bindings"

type Scalar = string | number | boolean | null | undefined
type Handler = (event: Event) => Scalar | void | Promise<unknown>
export type Slot = Output | (() => Output) | Handler | Inline | { current: Element | null }
type Value = Slot | ReturnType<typeof bind>
export type View = Node | Template
type Output = Scalar | View | View[]
// Each tag supplies parsing and attribute rules. Both share the binding plan.
export type Syntax = {
  cache: WeakMap<TemplateStringsArray, Plan>
  parse: (template: HTMLTemplateElement, parts: TemplateStringsArray) => void
  attribute: (el: Element, name: string, value: Value, report: (changed: boolean) => void) => void
}

function parseHTML(template: HTMLTemplateElement, parts: TemplateStringsArray) {
  template.innerHTML = parts.reduce((s, part, i) => {
    const slot = "{{slot" + (i-1) + "}}"
    // HTML moves non-whitespace text out of table structures during parsing.
    // Comments stay in place, including for consecutive row and cell slots.
    const tableSlot = /(?:<\/?(?:table|thead|tbody|tfoot|tr|td|th|caption|colgroup|col)\b[^>]*>|<!--\{\{slot\d+\}\}-->)\s*$/i.test(s)
    return s + (tableSlot ? "<!--" + slot + "-->" : slot) + part
  })
}
const htmlSyntax: Syntax = { cache: new WeakMap(), parse: parseHTML, attribute: htmlAttribute }

type Trace = (node: Element, changed: boolean) => void
let trace: Trace | undefined
export function withTrace<T>(log: Trace, work: () => T) {
  const previous = trace
  trace = log
  try { return work() } finally { trace = previous }
}

export function traceBinding(el: Element | null, changed: boolean) {
  reportBinding(changed)
  if (el) trace?.(el, changed)
}

function attribute(syntax: Syntax, el: Element, name: string, value: Value, reusable: boolean, dynamicStyle?: boolean) {
  if (name.startsWith("@")) {
    if (typeof value !== "function") throw Error("Expected an event handler")
    const event = name.slice(1)
    const listener = guardEvent(value)
    el.addEventListener(event, listener)
    onCleanup(() => el.removeEventListener(event, listener))
    return
  }
  if (name === "data-slot") {
    if (typeof value !== "string") throw Error("Expected a fixed slot name")
    if (value !== el.getAttribute(name)) el.setAttribute(name, value)
    return
  }
  const report = (changed: boolean) => traceBinding(el, changed)
  if (value && typeof value === "object" && "applyStyles" in value) {
    if ((name && name !== "style") || !(el instanceof HTMLElement || el instanceof SVGElement))
      throw Error("Expected a style attribute")
    if (!name && dynamicStyle) throw Error("Use separate bare attachments instead of a dynamic style attribute")
    value.applyStyles(el, report, reusable)
    return
  }
  if (name === "ref" && value && typeof value === "object" && "current" in value) {
    value.current = el
    onCleanup(() => { if (value.current === el) value.current = null })
    return
  }
  if (!name && syntax === htmlSyntax && value && typeof value === "object" && "connect" in value) {
    value.connect(el, report)
    return
  }
  if (!name) throw Error("Expected a style or form attachment")
  syntax.attribute(el, name, value, report)
}

// Shared with the opt-in template checker.
export function supportsAttribute(key: string, property: boolean) {
  return property ? /^(value|checked|disabled|hidden|selected|indeterminate)$/.test(key)
      : /^(class|style|title|placeholder|id|name|value|disabled|hidden|required|checked|selected|min|max|step|role|aria-[\w-]+|data-[\w-]+)$/.test(key)
}

function htmlAttribute(el: Element, name: string, value: Value, report: (changed: boolean) => void) {
  const property = name.startsWith(".")
  const key = property ? name.slice(1) : name
  const boolean = /^(disabled|hidden|required|checked|selected)$/.test(key)
  if (!supportsAttribute(key, property))
    throw Error("Unsupported binding " + name)
  bindAttribute(el, key, value, report, property, boolean)
}

export function bindAttribute(el: Element, key: string, value: Value, report: (changed: boolean) => void,
    property = false, boolean = false) {
  function update(next: unknown) {
    if (next != null && typeof next === "object") throw Error("Expected a scalar attribute")
    let changed: boolean
    if (property) {
      const target = key === "value" ? String(next ?? "") : !!next
      changed = Reflect.get(el, key) !== target
      if (changed) Reflect.set(el, key, target)
    } else {
      const target = boolean && typeof next === "boolean" ? (next ? "" : null) : next == null ? null : String(next)
      changed = el.getAttribute(key) !== target
      if (changed) target === null ? el.removeAttribute(key) : el.setAttribute(key, target)
    }
    if (typeof value === "function") report(changed)
  }
  if (typeof value === "function") effect(() => update((value as () => unknown)()), (el.getAttribute("data-slot") ?? el.localName) + " " + key)
  else update(value)
}

// Defer DOM creation until the insertion point can compare literal identities.
export function html(parts: TemplateStringsArray, ...values: Value[]) {
  return new Template(htmlSyntax, parts, values)
}

export class Template {
  run = scoped(<T>(work: () => T) => work())
  constructor(readonly syntax: Syntax, readonly parts: TemplateStringsArray, readonly values: Value[]) {}
}

export function materialize(view: View, bindings?: Binding[]): Node {
  if (!(view instanceof Template)) return view
  return view.run(() => instantiate(view, bindings))
}

type Binding = { index: number, apply: (value: Value) => void }
type Region = { start: Comment, end: Comment, view: View, bindings: Binding[] }

// Empty and multi-root templates both need a stable boundary. Arrays use
// positional identity. Use each when identity should follow a moving item.
function remove(region: Region) {
  const { start, end } = region
  while (start.nextSibling && start.nextSibling !== end) start.nextSibling.remove()
  start.remove()
  end.remove()
}

function reconcile(anchor: Text, old: Region[], views: View[]) {
  for (let i = old.length - 1; i >= views.length; i--) remove(old.pop()!)
  for (let i = 0; i < views.length; i++) {
    const view = views[i]
    const prev = old[i]
    if (prev && view instanceof Template && prev.view instanceof Template && view.syntax === prev.view.syntax && view.parts === prev.view.parts) {
      // The enclosing effect already disposed the previous subscriptions.
      // Rebind the new values and closures to the original DOM nodes.
      view.run(() => {
        for (const { index, apply } of prev.bindings) apply(view.values[index])
      })
      prev.view = view
      continue
    }
    if (prev && prev.view === view) continue
    const start = document.createComment("")
    const end = document.createComment("")
    const bindings: Binding[] = []
    const node = materialize(view, bindings)
    const before = prev?.start ?? anchor
    before.before(start, node, end)
    if (prev) remove(prev)
    old[i] = { start, end, view, bindings }
  }
}

// Ordinary text keeps its single effect. Allocate ranges only for DOM output.
function child(text: Text, value: Value, index: number, bindings?: Binding[]) {
  const parent = text.parentElement
  if (!bindings) {
    if (value instanceof Template || value instanceof Node) return text.replaceWith(materialize(value))
    if (Array.isArray(value)) return text.replaceWith(...value.map(item => materialize(item)))
  }
  let regions: Region[] | undefined
  function write(next: unknown, trace: boolean) {
    if (next instanceof Template || next instanceof Node || Array.isArray(next)) {
      if (text.data) text.data = ""
      reconcile(text, regions ??= [], Array.isArray(next) ? next : [next])
      return
    }
    if (next != null && typeof next === "object") throw Error("Expected text, a node or HTML")
    if (regions?.length) reconcile(text, regions, [])
    const target = String(next ?? "")
    const changed = text.data !== target
    if (changed) text.data = target
    if (trace || bindings) traceBinding(parent, changed)
  }
  function apply(slot: Value) {
    if (typeof slot === "function")
      effect(() => write((slot as () => Output)(), true), parent?.getAttribute("data-slot") ?? "Text")
    else write(slot, false)
  }
  bindings?.push({ index, apply })
  apply(value)
}

// Resolve markers once per literal. A clone has the same node order as the
// cached fragment until we start inserting children.
type Placeholder = { pos: number, index: number, name?: string, dynamicStyle?: boolean }
type Plan = { content: DocumentFragment, slots: Placeholder[] }

function nodesOf(fragment: DocumentFragment) {
  const walker = document.createTreeWalker(fragment)
  const nodes: Node[] = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  return nodes
}

function compile(syntax: Syntax, parts: TemplateStringsArray): Plan {
  const template = document.createElement("template")
  syntax.parse(template, parts)
  const { content } = template
  const labels: Placeholder[] = [], children: Placeholder[] = [], attributes: Placeholder[] = []
  if (parts.length === 1) return { content, slots: [] }
  const marker = /^\{\{slot(\d+)\}\}$/
  // Give every child expression its own text anchor, including table comments.
  for (const node of nodesOf(content)) {
    if ((node instanceof Text || node instanceof Comment) && /\{\{slot\d+\}\}/.test(node.data))
      node.replaceWith(...node.data.split(/(\{\{slot\d+\}\})/).filter(Boolean))
  }
  for (const [pos, node] of nodesOf(content).entries()) {
    if (node instanceof Text) {
      const match = marker.exec(node.data)
      if (match) {
        node.data = ""
        children.push({ pos, index: Number(match[1]) })
      }
    }
    if (!(node instanceof Element)) continue
    const dynamicStyle = node.getAttribute("style")?.includes("{{slot")
    // Reverse twice to keep attachment order within each element.
    for (const {name, value} of [...node.attributes].reverse()) {
      const bare = marker.test(name)
      if (bare && value) throw Error("Expected a standalone attachment")
      if (!bare && !value.includes("{{slot")) continue
      const match = marker.exec(bare ? name : value)
      if (!match) throw Error("Bind the whole attribute " + name)
      node.removeAttribute(name)
      const slots = name === "data-slot" ? labels : attributes
      slots.push({ pos, index: Number(match[1]), name: bare ? "" : name, dynamicStyle })
    }
  }
  // Label effects first. Populate options before setting a select's value.
  return { content, slots: [...labels, ...children, ...attributes.reverse()] }
}

function instantiate({ syntax, parts, values }: Template, bindings?: Binding[]) {
  let plan = syntax.cache.get(parts)
  if (!plan) {
    plan = compile(syntax, parts)
    syntax.cache.set(parts, plan)
  }
  const fragment = plan.content.cloneNode(true) as DocumentFragment
  if (!plan.slots.length) return fragment
  const nodes = nodesOf(fragment)
  for (const { pos, index, name, dynamicStyle } of plan.slots) {
    if (name === undefined) {
      child(nodes[pos] as Text, values[index], index, bindings)
      continue
    }
    const el = nodes[pos] as Element
    const apply = (next: Value) => attribute(syntax, el, name, next, !!bindings, dynamicStyle)
    bindings?.push({ index, apply })
    apply(values[index])
  }
  return fragment
}

export function render(root: HTMLElement, setup: () => View) {
  const stop = mount(() => root.replaceChildren(materialize(setup())))
  return () => { try { stop() } finally { root.replaceChildren() } }
}
