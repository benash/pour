var Rt=Object.defineProperty;var je=(e,t)=>{for(var n in t)Rt(e,n,{get:t[n],enumerable:!0,configurable:!0})};var Me={};je(Me,{batch:()=>q,bind:()=>S,boundary:()=>W,classes:()=>_,computed:()=>R,css:()=>L,each:()=>M,effect:()=>k,html:()=>u,inline:()=>E,onCleanup:()=>w,onMount:()=>j,onUpdate:()=>U,queryParam:()=>Y,render:()=>H,signal:()=>l,svg:()=>N});var pe={};je(pe,{addRow:()=>Kt,bareTicket:()=>xn,bill:()=>Ln,bulkSelect:()=>vo,cartSignals:()=>Eo,check:()=>bo,checkDepartures:()=>Ro,circle:()=>Zt,cleanup:()=>Hn,cleanupLifetime:()=>In,compareBatch:()=>Nn,compareBinding:()=>ho,compareBoundary:()=>Bo,compareClasses:()=>so,compareLists:()=>Xn,compareQueryParam:()=>Lo,compareStyles:()=>po,countCups:()=>zt,counters:()=>nn,cssTheme:()=>io,cups:()=>En,debounce:()=>On,dualCss:()=>Tn,editDraft:()=>wo,editHistory:()=>Rn,elementCallback:()=>oo,equality:()=>mn,failedSetup:()=>Vn,fetchCustomer:()=>Pn,fill:()=>fn,filterMenu:()=>An,flags:()=>pn,focus:()=>un,functionCard:()=>gt,geometry:()=>yn,greenText:()=>_t,greeting:()=>ln,groupChanges:()=>Jt,hello:()=>Gt,jsxCard:()=>yt,keyboardSave:()=>fo,lateReply:()=>Mo,lazyChild:()=>$n,listen:()=>mo,live:()=>Wn,liveBadge:()=>sn,measure:()=>Zn,menu:()=>cn,meter:()=>Bn,mountTiming:()=>eo,mounting:()=>bn,nameField:()=>Xt,nestedStations:()=>ko,note:()=>gn,notificationShelf:()=>Po,number:()=>go,orderMatch:()=>Kn,orderTree:()=>wn,pagedOrders:()=>$o,pendingTicket:()=>no,pickupField:()=>Cn,positionTrap:()=>Un,previous:()=>ro,progressStyles:()=>uo,property:()=>zn,reactiveCss:()=>co,reactiveHTML:()=>Fn,recovery:()=>rn,reorder:()=>Qn,requestLifecycle:()=>Ao,responsiveTicket:()=>ao,retryButton:()=>en,returnedTimer:()=>Dn,reviewOrder:()=>kn,rowMoves:()=>_n,scopedRules:()=>lo,setupTrap:()=>vn,shareState:()=>yo,sharedValidation:()=>tn,sheetTicket:()=>Sn,shops:()=>dn,shortcuts:()=>on,slots:()=>Gn,snapshot:()=>hn,sortOrders:()=>xo,spark:()=>No,stableCondition:()=>Jn,stampComparison:()=>to,stock:()=>an,stockSignals:()=>Co,svgFragments:()=>Oo,svgTemplates:()=>qo,teaStock:()=>So,templateReuse:()=>jn,temporaryNotice:()=>To,tickets:()=>Yn,together:()=>qn,toggle:()=>Mn,typeSize:()=>Yt,width:()=>Qt});function ce(e){let t=document.createDocumentFragment(),n=/("[^"]*")|(^\s*\/\/.*|#.*)|\b(export|import|from|type|class|new|as|function|const|let|return|if|else|match|case|switch|default|break|for|of|expect)\b|\b([A-Z]\w*|\w+(?=\())/g,o=0;for(let r of e.matchAll(n)){let s=document.createElement("span");s.className=r[1]?"literal":r[2]?"comment":r[3]?"keyword":"call",s.textContent=r[0],t.append(e.slice(o,r.index),s),o=r.index+r[0].length}return t.append(e.slice(o)),t}function Ue(){let{count:e,lines:t,full:n,definitions:o,files:r}={full:{files:["src/index.ts","src/framework.ts","src/template.ts","src/list.ts","src/core.ts","src/bindings.ts","src/styles.ts","src/svg.ts","src/queryParam.ts","src/regions.ts"],bytes:15767,gzip:6491},files:{"src/index.ts":`export * from "./core"

// Updates, lifecycle and DOM helpers
export { batch, onCleanup, onMount, onUpdate } from "./framework"
export { bind } from "./bindings"
export { classes, css, inline } from "./styles"
export { svg } from "./svg"

// Application state and navigation
export { queryParam } from "./queryParam"
export { boundary } from "./regions"
`,"src/framework.ts":`// Computations subscribe only to the sources they read on their last run.
type Profile = { component: string; runs: number; unchanged: number; ms: number }
type Subscriber = { profile?: ReturnType<typeof profile>; name: string; invalidate(): void; sources: Source[] }
// A source remembers the version each reader saw. Readers keep inputs in read order.
type Source = Map<Subscriber, number> & { name: string; version: number; refresh?: () => void }
const source = (name: string): Source => Object.assign(new Map<Subscriber, number>(), { name, version: 0 })
// Only withProfiling references this factory, so normal builds can omit it.
const live = new Map<Subscriber, Profile>()
function profile(sub: Subscriber) {
  const stats = { component: scope.component ?? "Root", runs: 0, unchanged: 0, ms: 0 }
  live.set(sub, stats)
  return {
    stats,
    stop: () => live.delete(sub),
    measure<T>(fn: () => T) {
      const start = performance.now()
      try { return fn() } finally { stats.runs++; stats.ms += performance.now() - start }
    },
  }
}
let scope: { component?: string; handle?: Catch; profile?: typeof profile } = {}
export function withProfiling<T>(setup: () => T) {
  return scoped(setup, { ...scope, profile })()
}
export function inComponent<T>(name: string, setup: () => T) {
  const parent = scope.component
  const path = parent ? parent + " / " + name : name
  return scoped(setup, { ...scope, component: path })()
}
export function dependencies() {
  return [...live].map(([sub, stats]) => ({
    ...stats, target: sub.name, inputs: sub.sources.map(s => s.name),
  }))
}
export function resetProfile() {
  for (const stats of live.values()) {
    stats.runs = stats.unchanged = stats.ms = 0
  }
}
export function reportBinding(changed: boolean) {
  if (!changed && active?.profile) active.profile.stats.unchanged++
}
let active: Subscriber | undefined
let batching = false
const pending = new Set<() => void>()

// Deferred work keeps the diagnostics path and error handler of its owner.
export function scoped<R, A extends unknown[]>(work: (...args: A) => R, captured = scope) {
  return (...args: A) => {
    const previous = scope
    scope = captured
    try { return work(...args) } finally { scope = previous }
  }
}

type Catch = (error: unknown) => void
export function withErrorHandler<T>(handle: Catch, setup: () => T) {
  return scoped(setup, { ...scope, handle })()
}

function guarded(work: () => void) {
  const handle = scope.handle
  if (!handle) return work
  return () => {
    try { work() } catch (error) { handle(error) }
  }
}

// Only listeners installed under a boundary need an async rejection handler.
export function guardEvent(listener: EventListener): EventListener {
  const handle = scope.handle
  if (!handle) return listener
  let live = true
  onCleanup(() => { live = false })
  function fail(error: unknown) { if (live) handle!(error) }
  return function (this: EventTarget, event) {
    try {
      const result: unknown = listener.call(this, event)
      if (result instanceof Promise) void result.catch(fail)
    } catch (error) { fail(error) }
  }
}

// Updaters and cleanup must not subscribe the surrounding observer.
function untrack<T>(read: () => T): T {
  const previous = active
  active = undefined
  try { return read() } finally { active = previous }
}

// Invalidation travels eagerly. Check actual values lazily, in read order.
// Stop at the first change since later dependencies may no longer be needed.
function changed(sub: Subscriber) {
  for (const input of sub.sources) {
    input.refresh?.()
    if (input.version !== input.get(sub)) return true
  }
  return false
}

function track(source: Source) {
  if (!active) return
  if (!source.has(active)) active.sources.push(source)
  source.set(active, source.version)
}

function detach(sub: Subscriber) {
  while (sub.sources.length) sub.sources.pop()!.delete(sub)
}

function evaluate<T>(sub: Subscriber, fn: () => T): T {
  const parent = active
  detach(sub)
  active = sub
  try { return sub.profile ? sub.profile.measure(fn) : fn() }
  finally { active = parent }
}

type Job = (() => void) & { effectName?: string; component?: string }
type Cause = { writer: Job; signals: string[] }
const notifying: string[] = []
const calculating: Subscriber[] = []
let running: Job | undefined
let causes: Map<Job, Cause> | undefined

export class ReactiveCycleError extends Error {
  constructor(readonly component: string, readonly target: string,
    readonly path: string[], readonly limit?: number) {
    const reason = limit ? "stopped after " + limit + " runs in one flush" : "recursive read"
    super("Reactive cycle in " + target + " (" + component + "), " + reason + ". " + path.join(" → "))
    this.name = "ReactiveCycleError"
  }
}

function jobName(job: Job) {
  return job.effectName || job.name || "anonymous job"
}

// Follow only the first invalidation that queued each pending run.
// Keep these edges local to the flush so disposed jobs are never retained.
function recentPath(job: Job) {
  const path = [jobName(job)]
  const seen = new Set<Job>()
  while (!seen.has(job)) {
    seen.add(job)
    const edge = causes?.get(job)
    if (!edge) break
    path.unshift(jobName(edge.writer), ...edge.signals)
    job = edge.writer
  }
  return path
}

export function drain(jobs: Set<() => void>) {
  if (!jobs.size) return
  const counts = new Map<Job, number>()
  let errors: unknown[] | undefined
  const component = scope.component ?? "Root"
  const parent = running, previous = causes
  causes = undefined
  const limit = 100
  try {
    for (const run of jobs as Set<Job>) {
      jobs.delete(run)
      const count = (counts.get(run) ?? 0) + 1
      if (count > limit) {
        throw new ReactiveCycleError(run.component ?? component, jobName(run), recentPath(run), limit)
      }
      counts.set(run, count)
      running = run
      // A skipped sibling could stay stale forever and ignore later writes.
      try { run() } catch (error) { (errors ??= []).push(error) }
    }
    if (errors?.length === 1) throw errors[0]
    if (errors) throw new AggregateError(errors, "Reactive updates failed")
  } finally {
    jobs.clear()
    running = parent
    causes = previous
  }
}

// Writes during a flush append to the same queue. Only its owner drains it.
export function batch(fn: () => void) {
  if (batching) { fn(); return }
  batching = true
  try { fn() } finally {
    try { drain(pending) } finally { batching = false }
  }
}

function notify(source: Source) {
  if (running) notifying.push(source.name)
  try { for (const sub of source.keys()) sub.invalidate() }
  finally { if (running) notifying.pop() }
}

export function signal<T>(value: T, name = "signal") {
  const readers = source(name)
  function write(next: T) {
    if (Object.is(value, next)) return
    value = next
    readers.version++
    if (readers.size) batch(() => notify(readers))
  }
  // Direct writes still accept functions as values.
  const set = Object.assign(write, {
    update: (step: (previous: T) => T) => write(untrack(() => step(value))),
  })
  return [() => { track(readers); return value }, set] as const
}

export function computed<T>(fn: () => T, name = "computed") {
  const component = scope.component ?? "Root"
  const calculate = scoped(fn)
  let initialized = false
  let state: "idle" | "stale" | "evaluating" = "idle"
  let value: T
  const readers = source(name)
  const sub: Subscriber = {
    name, sources: [],
    invalidate() {
      if (state !== "idle") return
      state = "stale"
      notify(readers)
    },
  }
  register(sub)
  readers.refresh = () => {
    if (state === "evaluating") {
      const path = calculating.slice(calculating.indexOf(sub)).map(s => s.name)
      throw new ReactiveCycleError(component, name, [...path, name])
    }
    if (initialized && state === "idle") return
    state = "evaluating"
    calculating.push(sub)
    try {
      if (!initialized || changed(sub)) {
        const next = evaluate(sub, calculate)
        if (!initialized || !Object.is(value, next)) readers.version++
        else if (sub.profile) sub.profile.stats.unchanged++
        value = next
        initialized = true
      }
    } catch (error) {
      initialized = false
      throw error
    } finally { calculating.pop(); state = "idle" }
  }
  return () => {
    readers.refresh!()
    track(readers)
    return value
  }
}

type Owner = Set<() => void>
let owner: Owner | undefined

function requireOwner() {
  if (!owner) throw Error("Lifecycle hooks need an active owner such as render or effect")
  return owner
}

function owned(cleanups: Owner, setup: () => void) {
  const previous = owner
  owner = cleanups
  try { setup() } finally { owner = previous }
}

function register(sub: Subscriber, cancel = () => {}) {
  if (owner && scope.profile) sub.profile = scope.profile(sub)
  const parent = owner
  const stop = () => {
    parent?.delete(stop)
    detach(sub)
    sub.profile?.stop()
    cancel()
  }
  parent?.add(stop)
  return stop
}

// Deferred mounts belong to the view that scheduled them, even when a
// different view happens to write the signal that triggers setup.
export function mount(setup: () => void) {
  return mountUnder(owner, setup)
}

function mountUnder(parent: Owner | undefined, setup: () => void) {
  const cleanups: Owner = new Set()
  let stopped = false
  function stop() {
    stopped = true
    parent?.delete(stop)
    disposeAll(cleanups)
  }
  parent?.add(stop)
  try { untrack(() => owned(cleanups, setup)) } catch (error) { stop(); throw error }
  // Setup can close its parent before registering its last cleanup.
  if (stopped) disposeAll(cleanups)
  return stop
}

function disposeAll(cleanups: Owner) {
  untrack(() => {
    const errors: unknown[] = []
    for (const cleanup of cleanups) {
      cleanups.delete(cleanup)
      try { cleanup() } catch (error) { errors.push(error) }
    }
    if (errors.length) throw new AggregateError(errors, "Cleanup failed")
  })
}

// Structural observers manage their own child lifetimes across updates.
function observe(fn: () => void, name: string, cleanup?: () => void) {
  let stopped = false
  function execute() {
    try { evaluate(sub, fn) } finally {
      // A callback can dispose its own scope before it returns a cleanup.
      if (stopped) {
        detach(sub)
        pending.delete(run)
        cleanup?.()
      }
    }
  }
  const evaluateNow = scoped(() => {
    if (!stopped && changed(sub)) execute()
  })
  const run = Object.assign(guarded(evaluateNow), {
    effectName: name, component: scope.component ?? "Root",
  })
  const sub: Subscriber = {
    name, sources: [],
    invalidate() {
      if (pending.has(run)) return
      if (running) (causes ??= new Map()).set(run, {writer: running, signals: notifying.slice()})
      pending.add(run)
    },
  }
  const stop = register(sub, () => {
    stopped = true
    pending.delete(run)
    cleanup?.()
  })
  try { batch(execute) } catch (error) { stop(); throw error }
  return stop
}

type Hook = () => void | (() => void)
function registerCleanup(dispose: ReturnType<Hook>) {
  if (typeof dispose === "function") onCleanup(dispose)
}

// Reuse one cleanup set for the lifetime of an observer.
function runHook(cleanups: Owner, fn: Hook) {
  disposeAll(cleanups)
  try { owned(cleanups, () => registerCleanup(fn())) }
  catch (error) { disposeAll(cleanups); throw error }
}

export function effect(fn: Hook, name = "effect") {
  const cleanups: Owner = new Set()
  return observe(() => runHook(cleanups, fn), name, () => disposeAll(cleanups))
}

// Keep one lifetime per key. The optional placement step receives the same
// handles in their new order, so the reactive core stays independent of DOM.
export function keyed<T, R>(
  items: () => readonly T[],
  key: (item: T, index: number) => string | number,
  setup: (item: () => T, index: () => number) => R,
  place?: (handles: R[]) => void,
) {
  const parent = owner
  function create(item: T, index: number, id: string | number) {
    const [read, set] = signal(item, String(id))
    const [position, move] = signal(index, "Position " + id)
    let handle!: R
    const stop = mountUnder(parent, () => { handle = setup(read, position) })
    return { set, move, handle, stop }
  }
  const children = new Map<string | number, ReturnType<typeof create>>()
  observe(() => {
    const list = items()
    const ids = list.map((item, i) => key(item, i))
    const next = new Set(ids)
    if (next.size !== ids.length) throw Error("Duplicate list key")

    const added = new Map<string | number, ReturnType<typeof create>>()
    try {
      ids.forEach((id, i) => {
        if (!children.has(id)) added.set(id, create(list[i], i, id))
      })
    } catch (error) {
      added.forEach(child => child.stop())
      throw error
    }
    for (const [id, child] of children) {
      if (!next.has(id)) {
        child.stop()
        children.delete(id)
      }
    }
    added.forEach((child, id) => children.set(id, child))
    batch(() => {
      const ordered = ids.map((id, i) => {
        const child = children.get(id)!
        child.set(list[i])
        child.move(i)
        return child.handle
      })
      place?.(ordered)
    })
  }, "Keyed rows")
}

// Tie external work to the same lifetime as effects and keyed children.
export function onCleanup(cleanup: () => void) {
  requireOwner().add(cleanup)
}

// Mount callbacks run after synchronous insertion. A reset can cancel them.
export function onMount(fn: Hook) {
  const parent = requireOwner()
  let cancelled = false
  const cancel = () => { cancelled = true }
  parent.add(cancel)
  queueMicrotask(scoped(guarded(() => {
    parent.delete(cancel)
    if (!cancelled) mountUnder(parent, () => registerCleanup(fn()))
  })))
}

// Only read() is tracked. A changed value replaces the previous child mount.
function watch<T>(read: () => T, setup: (value: T, previous: T) => ReturnType<Hook>, initial: boolean) {
  requireOwner()
  const cleanups: Owner = new Set()
  let previous: T
  let initialized = false
  observe(() => {
    const next = read()
    if (initialized ? !Object.is(next, previous) : initial)
      untrack(() => runHook(cleanups, () => setup(next, previous)))
    previous = next
    initialized = true
  }, initial ? "Conditional branch" : "Update", () => disposeAll(cleanups))
}

export function branch(condition: () => boolean, setup: (selected: boolean) => void) {
  watch(condition, setup, true)
}

export function onUpdate<T>(read: () => T, fn: (value: T, previous: T) => ReturnType<Hook>) {
  watch(read, fn, false)
}
`,"src/template.ts":`import { scoped, guardEvent, reportBinding, effect, mount, onCleanup } from "./framework"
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
    const tableSlot = /(?:<\\/?(?:table|thead|tbody|tfoot|tr|td|th|caption|colgroup|col)\\b[^>]*>|<!--\\{\\{slot\\d+\\}\\}-->)\\s*$/i.test(s)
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
      : /^(class|style|title|placeholder|id|name|value|disabled|hidden|required|checked|selected|min|max|step|role|aria-[\\w-]+|data-[\\w-]+)$/.test(key)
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
  const marker = /^\\{\\{slot(\\d+)\\}\\}$/
  // Give every child expression its own text anchor, including table comments.
  for (const node of nodesOf(content)) {
    if ((node instanceof Text || node instanceof Comment) && /\\{\\{slot\\d+\\}\\}/.test(node.data))
      node.replaceWith(...node.data.split(/(\\{\\{slot\\d+\\}\\})/).filter(Boolean))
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
`,"src/list.ts":`import { materialize, type View } from "./template"
import { keyed, onCleanup } from "./framework"

// Mark both ends so a row can contain several siblings or a nested dynamic view.
function row(content: Node) {
  const start = document.createComment("row")
  const end = document.createComment("/row")
  const fragment = document.createDocumentFragment()
  fragment.append(start, content, end)
  onCleanup(() => {
    const range = document.createRange()
    range.setStartBefore(start)
    range.setEndAfter(end)
    range.deleteContents()
  })
  return { start, end }
}

function placeBefore(before: Comment, { start, end }: ReturnType<typeof row>) {
  const parent = before.parentNode!
  if (parent === start.parentNode && parent.moveBefore) {
    // Moving a live node this way preserves browser state such as focus.
    let node: ChildNode = start
    while (true) {
      const next: ChildNode | null = node.nextSibling
      parent.moveBefore(node, before)
      if (node === end) break
      node = next!
    }
  } else {
    const range = document.createRange()
    range.setStartBefore(start)
    range.setEndAfter(end)
    // An older browser may blur a field when its row is detached.
    const focused = document.activeElement
    const restore = focused instanceof HTMLElement && range.intersectsNode(focused)
    parent.insertBefore(range.extractContents(), before)
    if (restore && focused !== document.activeElement) focused.focus({ preventScroll: true })
  }
}

// Find a longest increasing subsequence of old positions in the new order.
// Those rows can stay put. Each other surviving range moves exactly once.
export function stationary<T>(previous: readonly T[], next: readonly T[]) {
  const positions = new Map(previous.map((row, i) => [row, i]))
  const tails: number[] = []
  const chain: number[] = []
  next.forEach((item, i) => {
    const position = positions.get(item)
    if (position === undefined) return
    let lo = 0, hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (positions.get(next[tails[mid]])! < position) lo = mid + 1
      else hi = mid
    }
    chain[i] = lo ? tails[lo - 1] : -1
    tails[lo] = i
  })
  const keep = new Set<T>()
  for (let i = tails.at(-1) ?? -1; i >= 0; i = chain[i]) keep.add(next[i])
  return keep
}

export function each<T>(
  items: () => readonly T[],
  key: (item: T, index: number) => string | number,
  view: (item: () => T, index: () => number) => View,
  reportMoves?: (moves: number) => void,
) {
  const fragment = document.createDocumentFragment()
  const anchor = document.createComment("each")
  fragment.append(anchor)
  let previous: ReturnType<typeof row>[] = []
  keyed(items, key, (read, index) => row(materialize(view(read, index))), rows => {
    if (previous.length === rows.length && rows.every((entry, i) => entry === previous[i])) return
    const keep = stationary(previous, rows)
    let cursor = anchor, moves = 0
    for (let i = rows.length - 1; i >= 0; i--) {
      const entry = rows[i]
      if (!keep.has(entry)) {
        if (entry.start.parentNode === anchor.parentNode) moves++
        placeBefore(cursor, entry)
      }
      cursor = entry.start
    }
    previous = rows
    reportMoves?.(moves)
  })
  return fragment
}
`,"src/core.ts":`// Reactive state
export { signal, computed, effect } from "./framework"

// DOM rendering
export { html, render, type View } from "./template"
export { each } from "./list"
`,"src/bindings.ts":`import { effect, onCleanup } from "./framework"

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
`,"src/styles.ts":`import { effect, onCleanup } from "./framework"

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
  const vars: Record<\`--\${string}\`, Value> = {}
  slots.forEach((slot, i) => { vars[\`--\${entry.key}-\${i}\`] = slot })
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

type Properties = Partial<Record<Property | \`--\${string}\`, Value>>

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
`,"src/svg.ts":`import { Template, bindAttribute, type Syntax, type Slot } from "./template"

const syntax: Syntax = {
  cache: new WeakMap(),
  parse(template, parts) {
    // Parse even a lone path in SVG context. Never splice values into markup.
    const markup = parts.reduce((text, part, i) =>
      text + "{{slot" + (i - 1) + "}}" + (part.startsWith("/>") ? " " : "") + part)
    template.innerHTML = "<svg>" + markup + "</svg>"
    const wrapper = template.content.firstElementChild!
    if (template.content.childNodes.length !== 1 ||
        [...wrapper.querySelectorAll("*")].some(node => !(node instanceof SVGElement)))
      throw Error("Expected SVG markup")
    wrapper.replaceWith(...wrapper.childNodes)
  },
  attribute(el, name, value, report) {
    if (!/^(class|style|role|id|aria-[\\w-]+|data-[\\w-]+|fill|stroke|stroke-width|opacity|transform)$/.test(name)
        && !geometry[el.localName]?.test(name))
      throw Error("Unsupported SVG binding " + el.localName + "." + name)
    bindAttribute(el, name, value, report)
  },
}

const geometry: Record<string, RegExp> = {
  svg: /^(viewBox|preserveAspectRatio|width|height)$/,
  circle: /^(cx|cy|r)$/,
  rect: /^(x|y|width|height|rx|ry)$/,
  line: /^(x1|x2|y1|y2)$/,
  path: /^d$/,
  polyline: /^points$/,
}

export function svg(parts: TemplateStringsArray, ...values: Slot[]) {
  return new Template(syntax, parts, values)
}
`,"src/queryParam.ts":`import { signal, onCleanup } from "./framework"

// One typed URL parameter per view. Leave other parameters and anchors alone.
export function queryParam<const T extends string>(
  key: string, choices: readonly [T, ...T[]], anchor?: string,
) {
  const browser = window
  function parse() {
    const value = new URL(browser.location.href).searchParams.get(key)
    return choices.find(choice => choice === value) ?? choices[0]
  }
  const [current, set] = signal(parse(), "Query parameter " + key)
  const sync = () => set(parse())
  onCleanup(() => browser.removeEventListener("popstate", sync))
  browser.addEventListener("popstate", sync)

  function urlFor(value: T) {
    if (!choices.includes(value)) throw Error("Unknown query parameter value " + value)
    const url = new URL(browser.location.href)
    if (value === choices[0]) url.searchParams.delete(key)
    else url.searchParams.set(key, value)
    if (anchor) url.hash = anchor
    return url
  }
  function go(value: T, replace = false) {
    const url = urlFor(value)
    if (url.href !== browser.location.href) {
      const history = browser.history
      if (replace) history.replaceState(history.state, "", url)
      else history.pushState(history.state, "", url)
    }
    sync()
  }
  return { current, go, urlFor }
}
`,"src/regions.ts":`import { branch, signal, withErrorHandler } from "./framework"
import { materialize, type View } from "./template"

// A fragment is emptied on insertion. The comments travel with its contents
// and delimit the branch even when it contains zero or several siblings.
function boundaryBranch(condition: () => boolean, yes: () => View, no?: () => View) {
  const fragment = document.createDocumentFragment()
  const start = document.createComment("boundary")
  const end = document.createComment("/boundary")
  fragment.append(start, end)

  branch(condition, selected => {
    while (start.nextSibling && start.nextSibling !== end) {
      start.nextSibling.remove()
    }
    const view = selected ? yes : no
    if (view) end.before(materialize(view()))
  })
  return fragment
}

export function boundary(view: () => View, fallback: (error: unknown, retry: () => void) => View) {
  const [failure, set] = signal<{ error: unknown } | null>(null, "Boundary failure")
  return boundaryBranch(() => failure() !== null,
    () => fallback(failure()!.error, () => set(null)),
    () => {
      let failed = false
      function fail(error: unknown) {
        if (!failed) { failed = true; set({error}) }
      }
      try {
        return withErrorHandler(fail, () => materialize(view()))
      } catch (error) {
        // The branch switch disposes even a partially constructed view.
        fail(error)
        return document.createComment("Failed view")
      }
    })
}
`},definitions:{batch:{path:"src/framework.ts",line:184},signal:{path:"src/framework.ts",line:198},computed:{path:"src/framework.ts",line:213},effect:{path:"src/framework.ts",line:364},onCleanup:{path:"src/framework.ts",line:421},onMount:{path:"src/framework.ts",line:426},onUpdate:{path:"src/framework.ts",line:456},html:{path:"src/template.ts",line:113},render:{path:"src/template.ts",line:267},each:{path:"src/list.ts",line:65},bind:{path:"src/bindings.ts",line:13},css:{path:"src/styles.ts",line:8},classes:{path:"src/styles.ts",line:39},inline:{path:"src/styles.ts",line:53},svg:{path:"src/svg.ts",line:33},queryParam:{path:"src/queryParam.ts",line:4},boundary:{path:"src/regions.ts",line:22}},count:17,lines:999},s=(m)=>(m/1024).toFixed(1)+" KiB",i=document.querySelector(".library"),a=[[e,"primitives","One library import"],[t.toLocaleString("en-US"),"nonblank lines",n.files.length+" TypeScript files"],[s(n.bytes),"minified","Browser bundle"],[s(n.gzip),"gzipped","Minified + gzip"]];for(let[m,b,y]of a){let v=document.createElement("div"),x=document.createElement("strong"),A=document.createElement("small");x.textContent=String(m),A.textContent=String(y),v.append(x,b,A),i.append(v)}let c=document.querySelector("#source"),d=c.querySelector(".files"),p=c.querySelector("code"),f=(m)=>"#source-"+m.split("/").pop();for(let m of Object.keys(r).sort()){let b=document.createElement("a");b.href=f(m),b.textContent=m.split("/").pop(),d.append(b)}function h(){let m=location.hash.slice(8),b=Object.hasOwn(o,m)?o[m]:void 0,y=b?.path??Object.keys(r).find((x)=>f(x)===location.hash);if(!location.hash.startsWith("#source-")||!y)return;c.open=!0,c.querySelector("b").textContent=y;for(let x of d.querySelectorAll("a"))x.setAttribute("aria-current",String(x.hash===f(y)));p.replaceChildren();for(let[x,A]of r[y].split(`
`).entries()){let O=document.createElement("span");if(O.dataset.line=String(x+1),x+1===b?.line)O.className="definition";O.append(ce(A)),p.append(O)}c.scrollIntoView();let v=p.querySelector(".definition");p.parentElement.scrollTop=v?v.offsetTop-40:0}c.ontoggle=()=>{if(c.open&&!p.childNodes.length)location.hash="source-index.ts"},window.addEventListener("hashchange",h),document.addEventListener("click",(m)=>{let b=m.target instanceof Element&&m.target.closest("a");if(b&&b.hash===location.hash&&b.hash.startsWith("#source-"))h()}),h()}var We=(e)=>Object.assign(new Map,{name:e,version:0});var B={};function ze(e){if(!e&&P?.profile)P.profile.stats.unchanged++}var P,ke=!1,te=new Set;function X(e,t=B){return(...n)=>{let o=B;B=t;try{return e(...n)}finally{B=o}}}function Ge(e,t){return X(t,{...B,handle:e})()}function Je(e){let t=B.handle;if(!t)return e;return()=>{try{e()}catch(n){t(n)}}}function Ke(e){let t=B.handle;if(!t)return e;let n=!0;w(()=>{n=!1});function o(r){if(n)t(r)}return function(r){try{let s=e.call(this,r);if(s instanceof Promise)s.catch(o)}catch(s){o(s)}}}function ue(e){let t=P;P=void 0;try{return e()}finally{P=t}}function Qe(e){for(let t of e.sources)if(t.refresh?.(),t.version!==t.get(e))return!0;return!1}function Xe(e){if(!P)return;if(!e.has(P))P.sources.push(e);e.set(P,e.version)}function we(e){while(e.sources.length)e.sources.pop().delete(e)}function _e(e,t){let n=P;we(e),P=e;try{return e.profile?e.profile.measure(t):t()}finally{P=n}}var ve=[],le=[],J,ne;class Te extends Error{component;target;path;limit;constructor(e,t,n,o){let r=o?"stopped after "+o+" runs in one flush":"recursive read";super("Reactive cycle in "+t+" ("+e+"), "+r+". "+n.join(" → "));this.component=e;this.target=t;this.path=n;this.limit=o;this.name="ReactiveCycleError"}}function $e(e){return e.effectName||e.name||"anonymous job"}function At(e){let t=[$e(e)],n=new Set;while(!n.has(e)){n.add(e);let o=ne?.get(e);if(!o)break;t.unshift($e(o.writer),...o.signals),e=o.writer}return t}function Mt(e){if(!e.size)return;let t=new Map,n,o=B.component??"Root",r=J,s=ne;ne=void 0;let i=100;try{for(let a of e){e.delete(a);let c=(t.get(a)??0)+1;if(c>i)throw new Te(a.component??o,$e(a),At(a),i);t.set(a,c),J=a;try{a()}catch(d){(n??=[]).push(d)}}if(n?.length===1)throw n[0];if(n)throw AggregateError(n,"Reactive updates failed")}finally{e.clear(),J=r,ne=s}}function q(e){if(ke){e();return}ke=!0;try{e()}finally{try{Mt(te)}finally{ke=!1}}}function Ye(e){if(J)ve.push(e.name);try{for(let t of e.keys())t.invalidate()}finally{if(J)ve.pop()}}function l(e,t="signal"){let n=We(t);function o(s){if(Object.is(e,s))return;if(e=s,n.version++,n.size)q(()=>Ye(n))}let r=Object.assign(o,{update:(s)=>o(ue(()=>s(e)))});return[()=>(Xe(n),e),r]}function R(e,t="computed"){let n=B.component??"Root",o=X(e),r=!1,s="idle",i,a=We(t),c={name:t,sources:[],invalidate(){if(s!=="idle")return;s="stale",Ye(a)}};return et(c),a.refresh=()=>{if(s==="evaluating"){let d=le.slice(le.indexOf(c)).map((p)=>p.name);throw new Te(n,t,[...d,t])}if(r&&s==="idle")return;s="evaluating",le.push(c);try{if(!r||Qe(c)){let d=_e(c,o);if(!r||!Object.is(i,d))a.version++;else if(c.profile)c.profile.stats.unchanged++;i=d,r=!0}}catch(d){throw r=!1,d}finally{le.pop(),s="idle"}},()=>(a.refresh(),Xe(a),i)}var D;function xe(){if(!D)throw Error("Lifecycle hooks need an active owner such as render or effect");return D}function Ze(e,t){let n=D;D=e;try{t()}finally{D=n}}function et(e,t=()=>{}){if(D&&B.profile)e.profile=B.profile(e);let n=D,o=()=>{n?.delete(o),we(e),e.profile?.stop(),t()};return n?.add(o),o}function tt(e){return Se(D,e)}function Se(e,t){let n=new Set,o=!1;function r(){o=!0,e?.delete(r),Q(n)}e?.add(r);try{ue(()=>Ze(n,t))}catch(s){throw r(),s}if(o)Q(n);return r}function Q(e){ue(()=>{let t=[];for(let n of e){e.delete(n);try{n()}catch(o){t.push(o)}}if(t.length)throw AggregateError(t,"Cleanup failed")})}function Ce(e,t,n){let o=!1;function r(){try{_e(a,e)}finally{if(o)we(a),te.delete(i),n?.()}}let s=X(()=>{if(!o&&Qe(a))r()}),i=Object.assign(Je(s),{effectName:t,component:B.component??"Root"}),a={name:t,sources:[],invalidate(){if(te.has(i))return;if(J)(ne??=new Map).set(i,{writer:J,signals:ve.slice()});te.add(i)}},c=et(a,()=>{o=!0,te.delete(i),n?.()});try{q(r)}catch(d){throw c(),d}return c}function nt(e){if(typeof e==="function")w(e)}function ot(e,t){Q(e);try{Ze(e,()=>nt(t()))}catch(n){throw Q(e),n}}function k(e,t="effect"){let n=new Set;return Ce(()=>ot(n,e),t,()=>Q(n))}function rt(e,t,n,o){let r=D;function s(a,c,d){let[p,f]=l(a,String(d)),[h,m]=l(c,"Position "+d),b,y=Se(r,()=>{b=n(p,h)});return{set:f,move:m,handle:b,stop:y}}let i=new Map;Ce(()=>{let a=e(),c=a.map((f,h)=>t(f,h)),d=new Set(c);if(d.size!==c.length)throw Error("Duplicate list key");let p=new Map;try{c.forEach((f,h)=>{if(!i.has(f))p.set(f,s(a[h],h,f))})}catch(f){throw p.forEach((h)=>h.stop()),f}for(let[f,h]of i)if(!d.has(f))h.stop(),i.delete(f);p.forEach((f,h)=>i.set(h,f)),q(()=>{let f=c.map((h,m)=>{let b=i.get(h);return b.set(a[m]),b.move(m),b.handle});o?.(f)})},"Keyed rows")}function w(e){xe().add(e)}function j(e){let t=xe(),n=!1,o=()=>{n=!0};t.add(o),queueMicrotask(X(Je(()=>{if(t.delete(o),!n)Se(t,()=>nt(e()))})))}function st(e,t,n){xe();let o=new Set,r,s=!1;Ce(()=>{let i=e();if(s?!Object.is(i,r):n)ue(()=>ot(o,()=>t(i,r)));r=i,s=!0},n?"Conditional branch":"Update",()=>Q(o))}function it(e,t){st(e,t,!0)}function U(e,t){st(e,t,!1)}function Lt(e,t){e.innerHTML=t.reduce((n,o,r)=>{let s="{{slot"+(r-1)+"}}",i=/(?:<\/?(?:table|thead|tbody|tfoot|tr|td|th|caption|colgroup|col)\b[^>]*>|<!--\{\{slot\d+\}\}-->)\s*$/i.test(n);return n+(i?"<!--"+s+"-->":s)+o})}var lt={cache:new WeakMap,parse:Lt,attribute:qt},Bt;function ut(e,t){if(ze(t),e)Bt?.(e,t)}function Pt(e,t,n,o,r,s){if(n.startsWith("@")){if(typeof o!=="function")throw Error("Expected an event handler");let a=n.slice(1),c=Ke(o);t.addEventListener(a,c),w(()=>t.removeEventListener(a,c));return}if(n==="data-slot"){if(typeof o!=="string")throw Error("Expected a fixed slot name");if(o!==t.getAttribute(n))t.setAttribute(n,o);return}let i=(a)=>ut(t,a);if(o&&typeof o==="object"&&"applyStyles"in o){if(n&&n!=="style"||!(t instanceof HTMLElement||t instanceof SVGElement))throw Error("Expected a style attribute");if(!n&&s)throw Error("Use separate bare attachments instead of a dynamic style attribute");o.applyStyles(t,i,r);return}if(n==="ref"&&o&&typeof o==="object"&&"current"in o){o.current=t,w(()=>{if(o.current===t)o.current=null});return}if(!n&&e===lt&&o&&typeof o==="object"&&"connect"in o){o.connect(t,i);return}if(!n)throw Error("Expected a style or form attachment");e.attribute(t,n,o,i)}function Ot(e,t){return t?/^(value|checked|disabled|hidden|selected|indeterminate)$/.test(e):/^(class|style|title|placeholder|id|name|value|disabled|hidden|required|checked|selected|min|max|step|role|aria-[\w-]+|data-[\w-]+)$/.test(e)}function qt(e,t,n,o){let r=t.startsWith("."),s=r?t.slice(1):t,i=/^(disabled|hidden|required|checked|selected)$/.test(s);if(!Ot(s,r))throw Error("Unsupported binding "+t);Re(e,s,n,o,r,i)}function Re(e,t,n,o,r=!1,s=!1){function i(a){if(a!=null&&typeof a==="object")throw Error("Expected a scalar attribute");let c;if(r){let d=t==="value"?String(a??""):!!a;if(c=Reflect.get(e,t)!==d,c)Reflect.set(e,t,d)}else{let d=s&&typeof a==="boolean"?a?"":null:a==null?null:String(a);if(c=e.getAttribute(t)!==d,c)d===null?e.removeAttribute(t):e.setAttribute(t,d)}if(typeof n==="function")o(c)}if(typeof n==="function")k(()=>i(n()),(e.getAttribute("data-slot")??e.localName)+" "+t);else i(n)}function u(e,...t){return new V(lt,e,t)}class V{syntax;parts;values;run=X((e)=>e());constructor(e,t,n){this.syntax=e;this.parts=t;this.values=n}}function F(e,t){if(!(e instanceof V))return e;return e.run(()=>It(e,t))}function at(e){let{start:t,end:n}=e;while(t.nextSibling&&t.nextSibling!==n)t.nextSibling.remove();t.remove(),n.remove()}function ct(e,t,n){for(let o=t.length-1;o>=n.length;o--)at(t.pop());for(let o=0;o<n.length;o++){let r=n[o],s=t[o];if(s&&r instanceof V&&s.view instanceof V&&r.syntax===s.view.syntax&&r.parts===s.view.parts){r.run(()=>{for(let{index:f,apply:h}of s.bindings)h(r.values[f])}),s.view=r;continue}if(s&&s.view===r)continue;let i=document.createComment(""),a=document.createComment(""),c=[],d=F(r,c);if((s?.start??e).before(i,d,a),s)at(s);t[o]={start:i,end:a,view:r,bindings:c}}}function Nt(e,t,n,o){let r=e.parentElement;if(!o){if(t instanceof V||t instanceof Node)return e.replaceWith(F(t));if(Array.isArray(t))return e.replaceWith(...t.map((c)=>F(c)))}let s;function i(c,d){if(c instanceof V||c instanceof Node||Array.isArray(c)){if(e.data)e.data="";ct(e,s??=[],Array.isArray(c)?c:[c]);return}if(c!=null&&typeof c==="object")throw Error("Expected text, a node or HTML");if(s?.length)ct(e,s,[]);let p=String(c??""),f=e.data!==p;if(f)e.data=p;if(d||o)ut(r,f)}function a(c){if(typeof c==="function")k(()=>i(c(),!0),r?.getAttribute("data-slot")??"Text");else i(c,!1)}o?.push({index:n,apply:a}),a(t)}function Ee(e){let t=document.createTreeWalker(e),n=[];while(t.nextNode())n.push(t.currentNode);return n}function Ht(e,t){let n=document.createElement("template");e.parse(n,t);let{content:o}=n,r=[],s=[],i=[];if(t.length===1)return{content:o,slots:[]};let a=/^\{\{slot(\d+)\}\}$/;for(let c of Ee(o))if((c instanceof Text||c instanceof Comment)&&/\{\{slot\d+\}\}/.test(c.data))c.replaceWith(...c.data.split(/(\{\{slot\d+\}\})/).filter(Boolean));for(let[c,d]of Ee(o).entries()){if(d instanceof Text){let f=a.exec(d.data);if(f)d.data="",s.push({pos:c,index:Number(f[1])})}if(!(d instanceof Element))continue;let p=d.getAttribute("style")?.includes("{{slot");for(let{name:f,value:h}of[...d.attributes].reverse()){let m=a.test(f);if(m&&h)throw Error("Expected a standalone attachment");if(!m&&!h.includes("{{slot"))continue;let b=a.exec(m?f:h);if(!b)throw Error("Bind the whole attribute "+f);d.removeAttribute(f),(f==="data-slot"?r:i).push({pos:c,index:Number(b[1]),name:m?"":f,dynamicStyle:p})}}return{content:o,slots:[...r,...s,...i.reverse()]}}function It({syntax:e,parts:t,values:n},o){let r=e.cache.get(t);if(!r)r=Ht(e,t),e.cache.set(t,r);let s=r.content.cloneNode(!0);if(!r.slots.length)return s;let i=Ee(s);for(let{pos:a,index:c,name:d,dynamicStyle:p}of r.slots){if(d===void 0){Nt(i[a],n[c],c,o);continue}let f=i[a],h=(m)=>Pt(e,f,d,m,!!o,p);o?.push({index:c,apply:h}),h(n[c])}return s}function H(e,t){let n=tt(()=>e.replaceChildren(F(t())));return()=>{try{n()}finally{e.replaceChildren()}}}function Dt(e){let t=document.createComment("row"),n=document.createComment("/row");return document.createDocumentFragment().append(t,e,n),w(()=>{let r=document.createRange();r.setStartBefore(t),r.setEndAfter(n),r.deleteContents()}),{start:t,end:n}}function Vt(e,{start:t,end:n}){let o=e.parentNode;if(o===t.parentNode&&o.moveBefore){let r=t;while(!0){let s=r.nextSibling;if(o.moveBefore(r,e),r===n)break;r=s}}else{let r=document.createRange();r.setStartBefore(t),r.setEndAfter(n);let s=document.activeElement,i=s instanceof HTMLElement&&r.intersectsNode(s);if(o.insertBefore(r.extractContents(),e),i&&s!==document.activeElement)s.focus({preventScroll:!0})}}function Ft(e,t){let n=new Map(e.map((i,a)=>[i,a])),o=[],r=[];t.forEach((i,a)=>{let c=n.get(i);if(c===void 0)return;let d=0,p=o.length;while(d<p){let f=d+p>>>1;if(n.get(t[o[f]])<c)d=f+1;else p=f}r[a]=d?o[d-1]:-1,o[d]=a});let s=new Set;for(let i=o.at(-1)??-1;i>=0;i=r[i])s.add(t[i]);return s}function M(e,t,n,o){let r=document.createDocumentFragment(),s=document.createComment("each");r.append(s);let i=[];return rt(e,t,(a,c)=>Dt(F(n(a,c))),(a)=>{if(i.length===a.length&&a.every((f,h)=>f===i[h]))return;let c=Ft(i,a),d=s,p=0;for(let f=a.length-1;f>=0;f--){let h=a[f];if(!c.has(h)){if(h.start.parentNode===s.parentNode)p++;Vt(d,h)}d=h.start}i=a,o?.(p)}),r}var Ae=new WeakSet;function S(e,t,n={}){return{connect(o,r){if(!(o instanceof HTMLInputElement||o instanceof HTMLTextAreaElement||o instanceof HTMLSelectElement))throw Error("Expected a form control");let s=o,i=s instanceof HTMLInputElement&&s.type==="checkbox",a=i?"checked":"value",c=s instanceof HTMLInputElement&&s.type==="number",d=i?"boolean":c?"number":"string";if(s instanceof HTMLSelectElement&&s.multiple||s instanceof HTMLInputElement&&["radio","file"].includes(s.type))throw Error("Incompatible form binding");if(Ae.has(s))throw Error("Expected one bind() per form control");Ae.add(s),w(()=>{Ae.delete(s)});function p(b){if(typeof b!==d)throw Error("Incompatible form binding");let y=i?b:String(b),v=Reflect.get(s,a)!==y;if(v)Reflect.set(s,a,y);if(n.validate){let x=n.validate(b);s.setCustomValidity(x),s.setAttribute("aria-invalid",String(!!x))}r(v)}k(()=>p(e()),"Bind "+(s.dataset.slot??a));let f=(b)=>{if(b instanceof InputEvent&&b.isComposing)return;let y=s,v=i?y.checked:c?y.valueAsNumber:s.value;if(c)s.value=String(e());if(Number.isNaN(v))return;if(t(n.normalize?n.normalize(v):v),s.isConnected&&!Object.is(v,e()))p(e())},h=(b)=>{if(b.key==="Enter")s.blur()},m=c||i||s instanceof HTMLSelectElement?"change":"input";if(s.addEventListener(m,f),c)s.addEventListener("keydown",h);w(()=>{s.removeEventListener(m,f),s.removeEventListener("keydown",h)})}}}var dt=new WeakMap;function L(e,...t){let n=dt.get(e);if(!n){let i="data-css-"+crypto.getRandomValues(new Uint32Array(3)).join("-"),a=document.createElement("style"),c=e.reduce((d,p,f)=>d+"var(--"+i+"-"+(f-1)+")"+p);a.textContent="["+i+"] {"+c+"}",n={key:i,sheet:a,users:0},dt.set(e,n)}let o=n,r={};t.forEach((i,a)=>{r[`--${o.key}-${a}`]=i});let s=E(r);return{applyStyles(i,a,c){if(w(()=>{if(i.removeAttribute(o.key),--o.users===0)o.sheet.remove()}),o.users++===0)document.head.append(o.sheet);i.setAttribute(o.key,""),s.applyStyles(i,a,c)}}}function _(e,t){let n=Object.entries(t);return()=>{let o=[e];for(let[r,s]of n)if(typeof s==="function"?s():s)o.push(r);return o.join(" ")}}function E(e){return Object.assign(new pt,e)}class pt{applyStyles(e,t,n=!1){for(let[o,r]of Object.entries(this)){let i=function(a){let c=String(a??""),d=e.style.getPropertyValue(s)!==c;if(d)e.style.setProperty(s,c);if(typeof r==="function")t(d)},s=o.startsWith("--")?o:o.replace(/[A-Z]/g,(a)=>"-"+a.toLowerCase());if(n)w(()=>e.style.removeProperty(s));if(typeof r==="function")k(()=>i(r()),"Style "+s);else if(r!==void 0)i(r)}}}var jt={cache:new WeakMap,parse(e,t){let n=t.reduce((r,s,i)=>r+"{{slot"+(i-1)+"}}"+(s.startsWith("/>")?" ":"")+s);e.innerHTML="<svg>"+n+"</svg>";let o=e.content.firstElementChild;if(e.content.childNodes.length!==1||[...o.querySelectorAll("*")].some((r)=>!(r instanceof SVGElement)))throw Error("Expected SVG markup");o.replaceWith(...o.childNodes)},attribute(e,t,n,o){if(!/^(class|style|role|id|aria-[\w-]+|data-[\w-]+|fill|stroke|stroke-width|opacity|transform)$/.test(t)&&!Ut[e.localName]?.test(t))throw Error("Unsupported SVG binding "+e.localName+"."+t);Re(e,t,n,o)}},Ut={svg:/^(viewBox|preserveAspectRatio|width|height)$/,circle:/^(cx|cy|r)$/,rect:/^(x|y|width|height|rx|ry)$/,line:/^(x1|x2|y1|y2)$/,path:/^d$/,polyline:/^points$/};function N(e,...t){return new V(jt,e,t)}function Y(e,t,n){let o=window;function r(){let p=new URL(o.location.href).searchParams.get(e);return t.find((f)=>f===p)??t[0]}let[s,i]=l(r(),"Query parameter "+e),a=()=>i(r());w(()=>o.removeEventListener("popstate",a)),o.addEventListener("popstate",a);function c(p){if(!t.includes(p))throw Error("Unknown query parameter value "+p);let f=new URL(o.location.href);if(p===t[0])f.searchParams.delete(e);else f.searchParams.set(e,p);if(n)f.hash=n;return f}function d(p,f=!1){let h=c(p);if(h.href!==o.location.href){let m=o.history;if(f)m.replaceState(m.state,"",h);else m.pushState(m.state,"",h)}a()}return{current:s,go:d,urlFor:c}}function Wt(e,t,n){let o=document.createDocumentFragment(),r=document.createComment("boundary"),s=document.createComment("/boundary");return o.append(r,s),it(e,(i)=>{while(r.nextSibling&&r.nextSibling!==s)r.nextSibling.remove();let a=i?t:n;if(a)s.before(F(a()))}),o}function W(e,t){let[n,o]=l(null,"Boundary failure");return Wt(()=>n()!==null,()=>t(n().error,()=>o(null)),()=>{let r=!1;function s(i){if(!r)r=!0,o({error:i})}try{return Ge(s,()=>F(e()))}catch(i){return s(i),document.createComment("Failed view")}})}function Le(e){return Object.keys(Me).filter((t)=>t==="render"||new RegExp("\\b"+t+"(?=[(<`])").test(e))}function ft(e){let t=Le(e),n="../src";if(/\bView\b/.test(e))t.push("type View");let[o,r]=e.split(`

// Study helpers
`);return(r?.includes("namespace compose")?`/** @jsxRuntime classic */
/** @jsx compose */
`:"")+"import { "+t.sort().join(", ")+` } from "../src"

`+(r?r+`

`:"")+`const root = document.querySelector("main")!
render(root, () => {
`+o.split(`
`).map((i)=>"  "+i).join(`
`)+`
})`}function zt(){let[e,t]=l(0);return u`<button @click=${()=>t(e()+1)}>
    Cups · ${e}
  </button>`}function Gt(){return u`<strong>Hello, ${"Sam"}!</strong>`}function Jt(){function e(){let[i,a]=l(1),[c,d]=l(0),p=document.createElement("ol");k(()=>{let h=document.createElement("li");if(h.textContent=`Shelf ${i()} · Tray ${c()}`,i()+c()===0)h.textContent+=" · Missing cup!";p.append(h)});function f(){a(0),d(1)}return{move:f,log:p}}let t=e(),n=e(),[o,r]=l(!1);function s(){t.move(),q(n.move),r(!0)}return u`
    <button @click=${s} disabled=${o}>Move one cup</button>
    <div>Without batch${t.log}</div>
    <div>With batch${n.log}</div>`}function Kt(){let[e,t]=l([1,2]);return u`<button @click=${()=>t([...e(),e().length+1])}>Add ticket</button>
    ${M(e,(o)=>o,(o)=>u`<p>Ticket ${o}</p>`)}`}function Qt(){let e=document.createElement("p");return j(()=>{e.textContent=e.offsetWidth+" px"}),u`${e}`}function Xt(){let[e,t]=l("Sam");return u`<label>Name <input ${S(e,t)}></label>
    <p>Hello, ${e}!</p>`}function _t(){let e=L`color: teal; font-weight: bold;`;return u`<p ${e}>Ready for pickup</p>`}function Yt(){let e=E({fontSize:"24px"});return u`<p ${e}>Order ready</p>`}function Zt(){return N`<svg width="64" height="64" aria-label="Teal dot">
    <circle cx="32" cy="32" r="24" fill="teal" />
  </svg>`}function en(){function e(){return u`<button @click=${()=>{throw Error("Paper jam")}}>Jam printer</button>`}return W(e,(t,n)=>u`
    <p>${String(t)}</p><button @click=${n}>Retry</button>`)}function ht(e,...t){return()=>t.reduce((n,o,r)=>{let s=o();if(!Number.isFinite(s))throw Error("Expected a finite CSS number");return n+s+e[r+1]},e[0])}function mt(e,t){let n=R(()=>e().kind);return u`${()=>{let o=n(),r=()=>{let s=e();if(s.kind!==o)throw Error("Inactive case "+o);return s};return t[o](r)}}`}function Be(e){return()=>{let{view:t,cleanup:n}=e();return w(n),t}}function bt(e,t,n=0){let o=R(e),[r,s]=l({status:"idle"}),[i,a]=l(0);return k(()=>{let c=o();if(c===null)return s({status:"idle"});i();let d=new AbortController,p=d.signal;s({status:"loading"});let f=setTimeout(async()=>{let h;try{h={status:"ready",data:await t(c,p)}}catch(m){h={status:"failed",error:m}}if(!p.aborted)s(h)},n);return()=>{clearTimeout(f),d.abort()}}),{state:r,retry:()=>a.update((c)=>c+1)}}function tn(){let[e,t]=l(""),[n,o]=l(""),r=R(()=>e().trim().length<2?"Enter at least two characters.":"");return u`
    <label>Pickup name
      <input required aria-describedby="pickup-error"
        ${S(e,t,{validate:r})}>
    </label>
    <small id="pickup-error">${()=>e()&&r()}</small>
    <button disabled=${()=>!!r()}
      @click=${()=>o(e().trim())}>Make label</button>
    <output>${n}</output>
  `}function nn(){function e(){let[i,a]=l(0);return{read:i,add:()=>a.update((c)=>c+1)}}let t=e(),[n,o]=l(!1),r=e();function s(i,{read:a,add:c}){return u`<button @click=${c}>
      ${i} · ${a}
    </button>`}return u`
    <p>Main till · ${t.read} cups</p>
    ${s("Bar",t)} ${s("Window",t)}
    <hr>
    <button aria-pressed=${n} @click=${()=>o(!n())}>
      ${()=>n()?"Close patio":"Open patio"}
    </button>
    ${()=>n()?s("Patio",r):null}
  `}function on(){let[e,t]=l("No note yet"),[n,o]=l("");function r(s){if(!(s instanceof KeyboardEvent)||s.isComposing)return;if(s.key==="Enter")t(n());if(s.key==="Escape")o("")}return u`
    <input placeholder="Type a note and press Enter"
      aria-label="Note" ${S(n,o)} @keydown=${r}>
    <button @click=${()=>t(n())}>Save</button>
    <p aria-live="polite">Saved · ${e}</p>`}function rn(){let[e,t]=l(1);function n(){let[o,r]=l(!1);function s(){if(o())throw Error("Paper jam");return"Receipt · $"+e()*4}return u`<p>${s}</p>
      <button @click=${()=>r(!0)}>Jam printer</button>`}return u`
    <p>${e} × $4 latte</p>
    <button @click=${()=>t(e()+1)}>Add a latte</button>
    <div class="printer">
      ${W(n,(o,r)=>u`
        <p role="alert">${String(o)}</p>
        <button @click=${r}>Retry printer</button>`)}
    </div>`}function sn(){let[e,t]=l(!1),n=L`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 20px;
    background: ${()=>e()?"#d7efdf":"#ede7fa"};
    &::before {
      content: "";
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: ${()=>e()?"#087057":"#7342a3"};
    }
  `;return u`
    <strong ${n}>${()=>e()?"Ready":"Brewing"}</strong>
    <button @click=${()=>t(!e())}>Toggle</button>`}function an(){let[e,t]=l(3),n=()=>e()===0;return u`<p>In stock · ${e}</p>
    <button disabled=${n}
      @click=${()=>t(e()-1)}>
      ${()=>n()?"Sold out":"Sell one"}
    </button>`}function cn(){function e(t){let[n,o]=l(0);return u`<button @click=${()=>o(n()+1)}>
      ${t} · ${n}
    </button>`}return u`${e("Latte")} ${e("Tea")}`}function ln(){let[e,t]=l("");return u`<label>Pickup name
    <input ${S(e,t)}>
  </label>
  <p>For ${()=>e()||"guest"}</p>
  <button @click=${()=>t("Sam")}>Use Sam</button>`}function un(){let e={current:null},[t,n]=l(!0),[o,r]=l("");function s(){n(!t()),r(e.current?"Attached to a new input":"Cleared to null")}return u`
    ${()=>t()?u`
      <input ref=${e} aria-label="Order" value="Mocha">
    `:null}
    <button @click=${()=>e.current?.select()}
      disabled=${()=>!t()}>Select order</button>
    <button @click=${s}>
      ${()=>t()?"Remove":"Restore"}
    </button>
    <p>${o}</p>`}function dn(){let e=Y("shop",["Market","Park"]);return u`<p>Pickup · ${e.current}</p>
    <button @click=${()=>e.go("Market")}>Market</button>
    <button @click=${()=>e.go("Park")}>Park</button>`}function pn(){let[e,t]=l(!1);return u`<p class=${_("demo-tag",{paid:e})}>Latte · $4</p>
    <button @click=${()=>t(!e())}>
      ${()=>e()?"Undo":"Mark paid"}
    </button>`}function fn(){let[e,t]=l(25),n=E({height:"12px",borderRadius:"6px"}),o=E({...n,background:"teal",width:()=>e()+"%"}),r=E({...n,background:"slateblue",width:()=>100-e()+"%"});return u`<div class="pour-example">
    <p>In cup · ${o.width}</p>
    <div class="pour-track"><div ${o}></div></div>
    <p>In pitcher · ${r.width}</p>
    <div class="pour-track"><div ${r}></div></div>
    <button @click=${()=>t(e()+25)} disabled=${()=>e()===100}>Pour</button>
    <button @click=${()=>t(0)}>Reset</button>
  </div>`}function hn(){let[e,t]=l("Bar"),[n,o]=l(1),r=(a)=>"Ticket "+a+" · "+e(),[s,i]=l(r(n()));return U(n,(a)=>i(r(a))),u`<p>${s}</p>
    <button @click=${()=>t(e()==="Bar"?"Patio":"Bar")}>
      Station · ${e}
    </button>
    <button @click=${()=>o.update((a)=>a+1)}>Next ticket</button>`}function mn(){let[e,t]=l(0),n=R(()=>e()>=3),[o,r]=l(""),s=0;return k(()=>r((n()?"Full":"Room")+" · Runs "+ ++s)),u`<p>${o}</p>
    <button @click=${()=>t.update((i)=>i+1)}>Cups · ${e}</button>`}function bn(){let e=document.createElement("div"),t=H(e,()=>u`<p>Order mounted</p>`);return w(t),u`${e}<button @click=${t}>Unmount</button>`}function gn(){let[e,t]=l(!1);return u`<button @click=${()=>t(!e())}>
      ${()=>e()?"Discard":"Add note"}
    </button>
    ${()=>e()?u`<input aria-label="Note" placeholder="Note">`:null}`}function yn(){let[e,t]=l(8),n=N`<circle cx="32" cy="32" r=${e} fill="teal" />`,o=N`<svg viewBox="0 0 64 64" width="96" height="96"
    role="img" aria-label="Growing circle">${n}</svg>`;return u`<div>${o}</div>
    <button @click=${()=>t.update((r)=>r===24?8:r+4)}>
      Radius · ${e}
    </button>`}function de(e,t,n){return e(n===void 0?t:{...t,children:n})}function Pe(e){let[t,n]=l(!1);return u`<article class="order-study">
    <header><b>${e.title}</b>
      <button @click=${()=>n(!t())} aria-pressed=${t}>
        ${()=>t()?"Gift ✓":"Gift"}
      </button>
    </header>
    ${e.children}
    ${e.footer}
  </article>`}function Oe({count:e,add:t}){return u`<div><span>Cups · ${e}</span>
    <button @click=${t}>Add cup</button>
  </div>`}function qe({count:e}){return u`<footer>Total <b>${()=>"$"+e()*4}</b></footer>`}function gt(){let[e,t]=l(1);return u`
    <div class="pickup-board">
      <small>Pickup · 42</small>
      ${Pe({title:"Honey latte",children:Oe({count:e,add:()=>t(e()+1)}),footer:qe({count:e})})}
    </div>`}function yt(){let[e,t]=l(1);return u`
    <div class="pickup-board">
      <small>Pickup · 42</small>
      ${de(Pe,{title:"Honey latte",footer:de(qe,{count:e})},de(Oe,{count:e,add:()=>t(e()+1)}))}
    </div>`}function kn(){let[e,t]=l(""),[n,o]=l(!1),[r,s]=l(""),i=R(()=>({name:e(),deliver:n(),address:r()})),[a,c]=l(null),[d,p]=l("No orders yet"),f=R(()=>a()!==null&&a()===i()),h=R(()=>{if(!e().trim())return"Enter a name.";if(n()&&!r().trim())return"Enter a delivery address.";return""});function m(){let{name:v,deliver:x,address:A}=i();return v.trim()+(x?" · "+A.trim():" · Pickup")}function b(){q(()=>{t(""),o(!1),s(""),c(null)})}function y(v){if(v.preventDefault(),h())return;if(!f())return c(i());p("Saved for "+m()),b()}return u`<form class="order-form" @submit=${y}>
    <label>Name <input ${S(e,t)}></label>
    <label><input type="checkbox" ${S(n,o)}> Deliver</label>
    ${()=>n()?u`<label>Address
      <input ${S(r,s)}>
    </label>`:null}
    <p role="status">${()=>h()||(f()?m():"Ready to review")}</p>
    <div><button disabled=${()=>!!h()}>${()=>f()?"Confirm":"Review"}</button>
      <button type="button" @click=${b}>Reset</button></div>
    <aside>${d}</aside>
  </form>`}function vn(){let[e,t]=l("Tea");function n(o){let[r,s]=l("");return u`<label>${o}
      <input placeholder="Milk preference" ${S(r,s)}>
    </label>`}return u`
    <button @click=${()=>t(e()==="Tea"?"Latte":"Tea")}>
      Change drink
    </button>
    <div class="study-row">
      <b>Rebuild</b>${()=>n(e())}
    </div>
    <div class="study-row">
      <b>Pass getter</b>${n(e)}
    </div>`}function $n(){let[e,t]=l(!1),[n,o]=l(0);function r(){let[i,a]=l(1);return w(()=>o.update((c)=>c+1)),u`<button @click=${()=>a(i()+1)}>
      Add shot · ${i}
    </button>`}function s(i){return u`
      <button @click=${()=>t(!e())}>
        ${()=>e()?"Close":"Customize"}
      </button>
      ${()=>e()?i():null}`}return u`
    ${s(r)}
    <p>Details cleaned up · ${n}</p>`}function wn(){let[e,t]=l(["Tea","Mocha","Latte"]),n=()=>t([...e()].reverse());function o(i){let[a,c]=l("");return u`<input aria-label=${i} placeholder="Add a note"
      ${S(a,c)}>`}function r(i){return u`<label class="study-row">
      <b>${i}</b>${o(i)}
    </label>`}function s(){return M(e,(i)=>i,(i)=>r(i()))}return u`<button @click=${n}>Reverse queue</button>
    ${s()}`}function Tn(){let[e,t]=l(!1),[n,o]=l(!0),r=L`
    padding: 12px;
    border-radius: 10px;
    color: white;
    background-color: ${()=>e()?"#087057":"#7342a3"};
  `,s=E({backgroundColor:()=>n()?"#964017":null});return u`
    <div ${r}>Rule alone</div>
    <div ${r} ${s}>Rule + inline</div>
    <div ${s} ${r}>Inline + rule</div>
    <button @click=${()=>t(!e())}>
      ${()=>e()?"Rule → purple":"Rule → green"}
    </button>
    <button @click=${()=>o(!n())}>
      ${()=>n()?"Remove inline":"Restore inline"}
    </button>`}function xn(){let e=E({borderRadius:"24px"});function t(n){let[o,r]=l(!1),[s,i]=l(!1),c=L`
      &:enabled { background: ${()=>o()?"#087057":"#7342a3"}; }
      &:hover { text-decoration: underline; }
    `;return u`
      <article class="attachment">
        <strong>${n}</strong>
        <button ${e} ${c} @click=${()=>r(!o())}>
          ${()=>o()?"Ready":"Brewing"}
        </button>
        <label><input type="checkbox" .checked=${s} @change=${()=>i(!s())}> Extras</label>
        ${()=>s()?u`<footer><button @click=${()=>i(!1)}>Hide extras</button></footer>`:null}
      </article>`}return u`${t("Latte")}${t("Mocha")}`}function Sn(){let[e,t]=l(!1);function n(o){let[r,s]=l(!1),[i,a]=l(!1),c=()=>r()?"#087057":"#7342a3";return()=>{let d=e()?L`
        & > button {
          border-radius: 24px;
          background: ${c};
          &:hover { text-decoration: underline; }
        }
      `:L`
        & button {
          border-radius: 24px;
          background: ${c};
          &:hover { text-decoration: underline; }
        }
      `;return u`
        <article class="attachment" ${d}>
          <strong>${o}</strong>
          <button @click=${()=>s(!r())}>
            ${()=>r()?"Ready":"Brewing"}
          </button>
          <label><input type="checkbox" .checked=${i} @change=${()=>a(!i())}> Extras</label>
          ${()=>i()?u`<footer><button @click=${()=>a(!1)}>Hide extras</button></footer>`:null}
        </article>`}}return u`
    <label><input type="checkbox" @change=${()=>t(!e())}> Direct children only</label>
    ${n("Latte")}${n("Mocha")}`}function Cn(){let[e,t]=l("Sam"),[n,o]=l(!1),r=S(e,t),s={current:null};return u`
    <label>Pickup <input ${r} ref=${s} disabled=${n}></label>
    <label><input type="checkbox" ${S(n,o)}> Lock</label>
    <button disabled=${n} @click=${()=>s.current?.select()}>
      Select name
    </button>
    <p>Order for ${e}</p>`}function En(){let[e,t]=l(1);return u`<strong>Cups · ${e}</strong>
    <button @click=${()=>t(e()+1)}>Add a cup</button>
    <button @click=${()=>t(0)}>Clear</button>`}function Rn(){let[e,t]=l({values:["Tea"],at:0}),n=()=>e().values[e().at];function o(s){if(s===n())return;let{values:i,at:a}=e();t({values:[...i.slice(0,a+1),s],at:a+1})}function r(s){t.update((i)=>({...i,at:i.at+s}))}return u`
    <strong>${n}</strong>
    <button @click=${()=>o("Latte")}>Latte</button>
    <button @click=${()=>o("Chai")}>Chai</button>
    <button disabled=${()=>!e().at}
      @click=${()=>r(-1)}>Undo</button>
    <button disabled=${()=>e().at===e().values.length-1}
      @click=${()=>r(1)}>Redo</button>
    <p>History · ${()=>e().values.join(" → ")}</p>`}function An(){let e=["Latte","Iced tea","Tea","Mocha"],[t,n]=l(""),o=R(()=>{let r=t().trim().toLowerCase();return e.filter((s)=>s.toLowerCase().includes(r))});return u`
    <label>Find a drink <input ${S(t,n)}></label>
    <button @click=${()=>n("")}>Clear</button>
    <p>${()=>o().length} of ${e.length} drinks</p>
    <p>${()=>o().join(" · ")||"No drinks found"}</p>`}function Mn(){let[e,t]=l(!1);return u`<p>${()=>e()?"Iced":"Hot"} latte</p>
    <button @click=${()=>t.update((o)=>!o)}>Switch temperature</button>`}function Ln(){let[e,t]=l(1),n=R(()=>e()*4);return u`<strong>Total · $${n}</strong>
    <button @click=${()=>t(e()+1)}>
      Add latte · ${e} in cart
    </button>`}function Bn(){let[e,t]=l(1),n=document.createElement("progress");return n.max=4,k(()=>{n.value=e()}),u`${n}
    <button @click=${()=>t((e()+1)%5)}>
      Pour · ${e} / 4
    </button>`}function Pn(){let[e,t]=l([]),[n,o]=l({ok:0,cancelled:0,error:0,ms:0,bytes:0}),[r,s]=l(0),[i,a]=l(""),c=1,d=!1,p,[f,h]=l(1);k(()=>{let T=f();if(!T)return;let C=(T-1)%10+1,Ve="https://jsonplaceholder.typicode.com/users/"+C,ae=new AbortController,{signal:ee}=ae;a("Fetching user "+C+"…");let ge=!1,ye=performance.now();return fetch(Ve,{signal:ee,cache:"no-store"}).then(async(G)=>{if(!G.ok)throw Error("HTTP "+G.status);let Fe=await G.arrayBuffer(),Ct=performance.now()-ye,Et=JSON.parse(new TextDecoder().decode(Fe));if(ee.aborted)return;ge=!0,m({seq:T,id:C,status:"ok",name:Et.name,ms:Ct,bytes:Fe.byteLength})}).catch((G)=>{if(ee.aborted)return;ge=!0,m({seq:T,id:C,status:"error",name:String(G),ms:performance.now()-ye,bytes:0})}),()=>{if(ge)return;let G=performance.now()-ye;ae.abort(),m({seq:T,id:C,status:"cancelled",name:"Cancelled",ms:G,bytes:0})}});function m(T){if(t.update((C)=>[T,...C].slice(0,12)),o.update((C)=>({...C,[T.status]:C[T.status]+1,bytes:C.bytes+T.bytes,ms:C.ms+(T.status==="ok"?T.ms:0)})),T.status==="cancelled")return;if(a(""),r())p=setTimeout(b,300)}function b(){let T=d?2:1;s(r()-T);for(let C=0;C<T;C++)h(++c)}function y(T){d=T,s(10),b()}function v(){clearTimeout(p),s(0),h(0),a("")}w(()=>clearTimeout(p));let x=()=>!r()&&!i(),A=()=>r()>0,O=(T)=>T<1?"<1 ms":Math.round(T)+" ms";return u`<div class="bench">
    <div class="actions">
      <button disabled=${A} @click=${()=>h(++c)}>Next customer</button>
      <button disabled=${A} @click=${()=>y(!1)}>Queue 10</button>
      <button disabled=${A} @click=${()=>y(!0)}>Burst 10</button>
      <button disabled=${x} @click=${v}>Stop</button>
    </div>
    <div class="activity" aria-live="polite">
      <b>${()=>i()||(A()?"Between requests":"Idle")}</b>
      <span>${r} queued</span>
    </div>
    <div class="totals">
      <span>Avg fetch<b>${()=>n().ok?O(n().ms/n().ok):"—"}</b></span>
      <span>JSON bytes<b>${()=>n().bytes.toLocaleString()}</b></span>
      <span>Received<b>${()=>n().ok}</b></span>
      <span>Cancelled<b>${()=>n().cancelled}</b></span>
      <span>Errors<b>${()=>n().error}</b></span>
      <span>Requests<b>${()=>n().ok+n().cancelled+n().error+Number(!!i())}</b></span>
    </div>
    <div class="requests">
      <div class="line"><span>ID</span><span>Latest first</span><span>Time</span><span>Bytes</span></div>
      ${M(e,(T)=>T.seq,(T)=>{let C=T();return u`<div class=${"line "+C.status}>
          <span>${C.id}</span><span>${C.name}</span>
          <span>${O(C.ms)}</span><span>${C.bytes||"—"}</span>
        </div>`})}
    </div>
  </div>`}function On(){let[e,t]=l(""),[n,o]=l("");return k(()=>{let r=e(),s=setTimeout(()=>o(r),600);return()=>clearTimeout(s)}),u`<label>Note <input ${S(e,t)}></label>
    <p>Saved · ${()=>n()||"—"}</p>`}function qn(){let[e,t]=l(0),[n,o]=l(""),r=0;k(()=>o(e()+" cups · "+ ++r+" runs"));function s(){t(e()+1),t(e()+1)}return u`<p>${n}</p>
    <button @click=${s}>Two writes</button>
    <button @click=${()=>q(s)}>Batched</button>`}function Nn(){function e(c){let d=[];k(()=>{d.push(c())}),d.length=0;let[p,f]=l("—");return{log:p,publish:()=>f(d.splice(0).join(" → "))}}function t(){let[c,d]=l(6),[p,f]=l(0),h=e(()=>c()+p());function m(b){d(c()-b),f(p()+b)}return{move:m,...h}}let n=t(),o=t(),[r,s]=l({stock:6,order:0}),i=e(()=>r().stock+r().order);function a(c){n.move(c),q(()=>o.move(c)),s({stock:r().stock-c,order:r().order+c});for(let d of[n,o,i])d.publish()}return u`
    <p>Shelf · ${()=>r().stock} / Order · ${()=>r().order}</p>
    <button @click=${()=>a(1)}
      disabled=${()=>!r().stock}>Add cup</button>
    <button @click=${()=>a(-1)}
      disabled=${()=>!r().order}>Return cup</button>
    <b>Totals seen by each effect</b>
    <div class="readouts">
      <p>Two writes <b>${n.log}</b></p>
      <p>With batch <b>${o.log}</b></p>
      <p>One object <b>${i.log}</b></p>
    </div>`}function Hn(){let[e,t]=l(!1),[n,o]=l(0);function r(){let s=setInterval(()=>o.update((i)=>i+1),1e3);return w(()=>clearInterval(s)),u`<p>Brewing…</p>`}return u`<strong>${n}s</strong>
    <button @click=${()=>t(!e())}>
      ${()=>e()?"Pause":"Start"}
    </button>
    ${()=>e()?r():null}`}function In(){let[e,t]=l(!1),[n,o]=l("Ana"),[r,s]=l(0),[i,a]=l(0);function c(){w(()=>s.update((p)=>p+1));let d=document.createElement("b");return k(()=>(d.textContent=n(),()=>a.update((p)=>p+1))),d}return u`
    <button @click=${()=>t(!e())}>
      ${()=>e()?"Close":"Open"}
    </button>
    <button disabled=${()=>!e()}
      @click=${()=>o(n()==="Ana"?"Sam":"Ana")}>
      Rename
    </button>
    <p>Ticket · ${()=>e()?c():"Closed"}</p>
    <div class="readouts">
      <p>View cleanups <b>${r}</b></p>
      <p>Effect cleanups <b>${i}</b></p>
    </div>`}function Dn(){let[e,t]=l(!1),[n,o]=l(0),r=Be(()=>{let s=setInterval(()=>o.update((i)=>i+1),1e3);return{view:u`<p>Brewing…</p>`,cleanup:()=>clearInterval(s)}});return u`<strong>${n}s</strong>
    <button @click=${()=>t(!e())}>
      ${()=>e()?"Pause":"Start"}
    </button>
    ${()=>e()?r():null}`}function Vn(){let[e,t]=l(0),[n,o]=l(0);function r(){let s=new EventTarget;function i(p){return s.addEventListener("order",p),()=>s.removeEventListener("order",p)}function a(){throw Error("Printer offline")}function c(){return w(i(()=>t.update((p)=>p+1))),a()}let d=Be(()=>{let p=i(()=>o.update((f)=>f+1));return{view:a(),cleanup:p}});for(let p of[c,d])try{H(document.createElement("div"),p)}catch{}s.dispatchEvent(new Event("order"))}return u`<button @click=${r}>Fail setup and send order</button>
    <p>Orders received after failure</p>
    <p>onCleanup · ${e}</p>
    <p>Returned cleanup · ${n}</p>`}function Fn(){let[e,t]=l({kind:"brewing",minutes:2});function n(){let i=e();switch(i.kind){case"brewing":return u`<p>${i.minutes} min left</p>
          <input aria-label="Note" placeholder="Write a note">
          <button @click=${()=>t({...i,minutes:i.minutes+1})}>Add a minute</button>`;case"ready":return u`<p>Pickup · ${i.shelf}</p>`;case"failed":return u`<p role="alert">${i.reason}</p>`}}return u`<div class="drink-state">${n}</div>
    <button @click=${()=>t({kind:"brewing",minutes:2})}>Brew</button>
    <button @click=${()=>t({kind:"ready",shelf:"B"})}>Ready</button>
    <button @click=${()=>t({kind:"failed",reason:"No milk"})}>Fail</button>`}function jn(){let[e,t]=l(2),[n,o]=l(!1);function r(s){let i=(d)=>u`<span>${d} min</span>
      <input aria-label=${s} placeholder="Write a note">`;function a(d){let p=document.createElement("input");return p.placeholder="Write a note",p.setAttribute("aria-label",s),u`<span>${d} min</span> ${p}`}return u`<div class="identity-test">
      <b>${s==="reuse"?"Reuse template":"Replace DOM"}</b>
      ${()=>{if(n())return u`<p>Ready for pickup</p>`;return s==="reuse"?i(e()):a(e())}}
    </div>`}return u`${r("replace")}${r("reuse")}
    <button disabled=${n}
      @click=${()=>t(e()+1)}>Add a minute</button>
    <button @click=${()=>o(!n())}>
      ${()=>n()?"Brew again":"Mark ready"}
    </button>`}function Un(){let[e,t]=l(["Ana","Bo"]);return u`<div class="order-rows">${()=>e().map((r)=>u`<label>${r}
      <input placeholder="Drink">
    </label>`)}</div>
    <button @click=${()=>t([...e()].reverse())}>Reverse queue</button>`}function Wn(){let[e,t]=l(1);return u`<p>At setup · ${e()}</p>
    <p>Live · ${e}</p>
    <button @click=${()=>t(e()+1)}>Next ticket</button>`}function zn(){let[e,t]=l(!0);return u`<input type="checkbox" .checked=${e}
      disabled aria-label="Hot">
    <button @click=${()=>t(!e())}>Toggle hot</button>`}function Gn(){let[e,t]=l(1);return((o,r)=>u`<b>${o}</b> ${r.body()}`)("Pickup",{body:()=>u`<button @click=${()=>t(e()+1)}>
      Call ticket ${e}
    </button>`})}function Jn(){let[e,t]=l(1),n=R(()=>e()>0);function o(){let[r,s]=l("");return u`<input aria-label="Order note" placeholder="Order note"
      ${S(r,s)}>`}return u`<p>Cups · ${e}</p>
    <button @click=${()=>t.update((r)=>r+1)}>Add cup</button>
    <button @click=${()=>t(0)}>Empty</button>
    ${()=>n()?o():null}`}function Kn(){let[e,t]=l({kind:"brewing",minutes:2}),n=mt(e,{brewing:(i)=>u`
      <p>Ready in ${()=>i().minutes} min</p>
      <input placeholder="Barista note" aria-label="Barista note">
      <button @click=${()=>t({kind:"brewing",minutes:i().minutes+1})}>Add a minute</button>`,ready:(i)=>u`<p>Pick up at ${()=>i().shelf}</p>`,failed:(i)=>u`<p>${()=>i().reason}</p>`});return u`<div>${n}</div>
    <button @click=${()=>t({kind:"brewing",minutes:2})}>Brew</button>
    <button @click=${()=>t({kind:"ready",shelf:"Shelf B"})}>Ready</button>
    <button @click=${()=>t({kind:"failed",reason:"Out of milk"})}>Fail</button>`}function Qn(){let[e,t]=l(["Ana","Bo"]),n=()=>t([...e()].reverse());return u`${M(e,(o)=>o,(o,r)=>u`<label>${()=>r()+1}. ${o}
      <input placeholder="Drink">
    </label>`)}
  <button @click=${n}>Reverse queue</button>`}function Xn(){let[e,t]=l(["Ana","Bo","Cy"]),n=()=>t([...e()].reverse()),o=()=>t(e().slice(1));function r(s){let[i,a]=l(0),[c,d]=l(0);function p(h){a.update((y)=>y+1),w(()=>d.update((y)=>y+1));let[m,b]=l(0);return u`<div class="cup-row">
        <label>${h}<input placeholder="Note"></label>
        <button @click=${()=>b(m()+1)}>
          + Cup · ${m}
        </button>
      </div>`}let f=s?M(e,(h)=>h,(h)=>p(h())):()=>e().map(p);return u`<div class="cup-list">
      <b>${s?"each":".map()"}</b>
      <small>${i} setups · ${c} cleanups</small>
      ${f}
    </div>`}return u`
    <button @click=${n}
      disabled=${()=>e().length<2}>Reverse</button>
    <button @click=${o}
      disabled=${()=>e().length<2}>Serve first</button>
    ${r(!1)}
    ${r(!0)}`}function _n(){let[e,t]=l(["A","B","C","D","E","F"]),[n,o]=l(0),[r,s]=l(0),i=document.createElement("div");i.className="move-strip";let a=new Map(e().map((d)=>{let p=document.createElement("span");return p.textContent=d,i.append(p),[d,p]}));function c(d){let p=null,f=0;for(let h of d.toReversed()){let m=a.get(h);if(m.nextSibling!==p)i.insertBefore(m,p),f++;p=m}s(f),t(d)}return u`
    <b>Backward scan · ${r} moved</b>
    ${i}
    <b>each · ${n} moved</b>
    <div class="move-strip">
      ${M(e,(d)=>d,(d)=>u`<span>${d}</span>`,o)}
    </div>
    <button @click=${()=>c([e().at(-1),...e().slice(0,-1)])}>Last to first</button>
    <button @click=${()=>c([...e().slice(1),e()[0]])}>First to last</button>
    <button @click=${()=>c(e().toReversed())}>Reverse</button>`}function Yn(){let[e,t]=l([1,2]),n=3;return u`<button @click=${()=>t([...e(),n++])}>
    New ticket
  </button>
  ${M(e,(o)=>o,(o)=>u`
    <button @click=${()=>t(e().filter((r)=>r!==o()))}>
      Serve ${o}
    </button>`)}`}function Zn(){let[e,t]=l(!1);function n(){let[o,r]=l(0),s=document.createElement("div");return s.textContent="Pickup ticket",j(()=>r(s.offsetWidth)),u`${s}<p>Mounted at ${o}px wide</p>`}return u`<button @click=${()=>t(!e())}>
    ${()=>e()?"Close":"Mount ticket"}
  </button>${()=>e()?n():null}`}function eo(){let[e,t]=l(!1),[n,o]=l("—"),[r,s]=l("—"),[i,a]=l("—"),[c,d]=l("—");function p(){let h=document.createElement("div");h.textContent="Pickup ticket";let m=()=>h.isConnected?h.offsetWidth+" px":"Detached";k(()=>o(m())),queueMicrotask(()=>s(m()));let b=!0;return w(()=>{b=!1}),queueMicrotask(()=>{if(b)a(m())}),j(()=>d(m())),h}function f(h){if(t(!1),a("Skipped"),d("Skipped"),t(!0),h)t(!1)}return u`
    <button @click=${()=>f(!1)}>Mount</button>
    <button @click=${()=>f(!0)}>Mount then remove</button>
    <div class="readouts">
      <p>effect <b>${n}</b></p>
      <p>queueMicrotask <b>${r}</b></p>
      <p>Guarded task <b>${i}</b></p>
      <p>onMount <b>${c}</b></p>
    </div>
    ${()=>e()?p():null}`}function to(){let[e,t]=l(1),[n,o]=l("Bar"),[r,s]=l(""),[i,a]=l("No new ticket"),c=(d)=>"#"+d+" · "+n();return k(()=>s(c(e()))),U(e,(d)=>a(c(d))),u`
    <button @click=${()=>t.update((d)=>d+1)}>Issue ticket</button>
    <button @click=${()=>o(n()==="Bar"?"Patio":"Bar")}>Switch station</button>
    <div class="readouts">
      <p>effect <b>${r}</b></p>
      <p>onUpdate <b>${i}</b></p>
    </div>`}function no(){let[e,t]=l("Bar"),[n,o]=l(null),r=()=>n()?.id??0,[s,i]=l("Idle"),[a,c]=l("Idle"),[d,p]=l("Idle");function f(){o({id:r()+1,station:e()})}function h(b,y,v){let x="#"+b+" · "+y;return v("Queued "+x),()=>v("Cancelled "+x)}let m=0;return k(()=>{let b=r();if(b===m)return;return m=b,h(b,e(),i)}),k(()=>{let b=n();if(b)return h(b.id,b.station,c)}),U(r,(b)=>h(b,e(),p)),u`
    <p>Current station · ${e}</p>
    <button @click=${f}>Issue ticket</button>
    <button @click=${()=>t(e()==="Bar"?"Patio":"Bar")}>Switch station</button>
    <div class="readouts">
      <p>Guarded effect <b>${s}</b></p>
      <p>Snapshot + effect <b>${a}</b></p>
      <p>onUpdate <b>${d}</b></p>
    </div>`}function oo(){function e(i){let a={current:null};return j(()=>{if(a.current)return i(a.current)}),a}let[t,n]=l(!1),[o,r]=l(0);function s(){let i=e((a)=>{a.focus();let c=setInterval(()=>r.update((d)=>d+1),1e3);return()=>clearInterval(c)});return u`<input ref=${i} aria-label="Draft" placeholder="Note">`}return u`<p>Editing time · ${o}s</p>
    <button @click=${()=>n(!t())}>
      ${()=>t()?"Close":"Edit"}
    </button>
    ${()=>t()?s():null}`}function ro(){let[e,t]=l(1),[n,o]=l("No edits yet");return U(e,(r,s)=>{o("Changed from "+s+" to "+r)}),u`<p>${n}</p>
    <button @click=${()=>t(e()+1)}>Add a cup</button>`}function so(){let[e,t]=l(!1),[n,o]=l(!1),[r,s]=l(!1),i=_("drink-tag",{paid:e,rush:n,iced:r}),a=()=>["drink-tag",e()&&"paid",n()&&"rush",r()&&"iced"].filter(Boolean).join(" ");return u`
    <button aria-pressed=${e} @click=${()=>t(!e())}>Paid</button>
    <button aria-pressed=${n} @click=${()=>o(!n())}>Rush</button>
    <button aria-pressed=${r} @click=${()=>s(!r())}>Iced</button>
    <p class=${i}>classes · ${i}</p>
    <p class=${a}>Array · ${a}</p>`}function io(){let[e,t]=l(!1),[n,o]=l(!1),r=()=>e()?"#6743a1":"#126348",s=()=>n()?"#a24021":null,i=E({"--ticket-ink":r}),a=E({"--ticket-ink":s});return u`<div ${i}>
    <style>
      .pickup-label {
        display: inline-block; background: var(--ticket-ink);
        color: white; border-radius: 8px; padding: 6px 12px;
      }
    </style>
    <p><span class="pickup-label">Main</span>
      <span class="pickup-label" ${a}>Annex</span>
    </p>
    <button @click=${()=>t(!e())}>Switch theme</button>
    <button @click=${()=>o(!n())}>
      ${()=>n()?"Inherit theme":"Override annex"}
    </button>
  </div>`}function ao(){let[e,t]=l(!1),o=E({maxWidth:()=>e()?"154px":null});return u`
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
    <div class="receipt-frame" ${o}>
      <div class="receipt-item"><b>Honey latte</b><span>$5.00</span></div>
    </div>
    <button @click=${()=>t(!e())}>
      ${()=>e()?"Widen ticket":"Narrow ticket"}
    </button>`}function co(){let[e,t]=l([1,2]);function n(o){let[r,s]=l(o===1?.25:.75),[i,a]=l(!1),c=()=>i()?"#b54724":"teal",d=E({backgroundColor:c,transform:()=>"scaleX("+r()+")"}),p=L`
      & > i {
        color: ${c};
        background-color: currentColor;
        transform: scaleX(${r});
      }
      &:hover > i { outline: 2px solid currentColor; }
    `;return u`<div>
      <button @click=${()=>s(r()%1+.25)}>
        Advance #${o} · ${()=>r()*100}%
      </button>
      <button aria-pressed=${i} @click=${()=>a(!i())}>
        ${()=>i()?"Normal":"Urgent"}
      </button>
      <p>inline()</p><div class="recipe-track"><i ${d}></i></div>
      <p>css tag</p><div class="recipe-track" ${p}><i></i></div>
    </div>`}return u`<div>
    <style>
      .recipe-track { background:#edf2ee; margin-bottom:12px }
      .recipe-track > i { display:block; height:12px; transform-origin:left }
    </style>
    <button @click=${()=>t(e().length?e().slice(1):[1,2])}>
      ${()=>e().length?"Remove first":"Restore orders"}
    </button>
    ${M(e,(o)=>o,(o)=>n(o()))}
  </div>`}function lo(){let[e,t]=l([1,2]);function n(o){let[r,s]=l(o===1?25:75),i=L`
      display: block;
      background: #edf2ee;
      border-radius: 6px;
      & > i {
        display: block;
        width: ${()=>r()+"%"};
        height: 10px;
        background: teal;
        border-radius: inherit;
      }
    `,a=E({"--done":()=>r()+"%"});return u`<div>
      <button @click=${()=>s(r()%100+25)}>
        Advance #${o} · ${r}%
      </button>
      <p>Stylesheet</p>
      <span class="recipe-meter" ${a}><i></i></span>
      <p>Native @scope</p>
      <span class="meter" ${a}><i></i></span>
      <p>Reactive CSS tag</p>
      <span ${i}><i></i></span>
    </div>`}return u`<div>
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
    <button @click=${()=>t(e().length?e().slice(1):[1,2])}>
      ${()=>e().length?"Remove first":"Restore orders"}
    </button>
    ${M(e,(o)=>o,(o)=>n(o()))}
  </div>`}function uo(){let[e,t]=l(.25),n=()=>"scaleX("+e()+")",o=E({transform:n}),r=E({"--progress":e}),s=(a,c)=>u`
    <p>${a}</p><div class="pour-track">${c}</div>`;function i(a){if(!(a.currentTarget instanceof HTMLElement))return;let c=a.currentTarget.parentElement.querySelectorAll("i");for(let d of c)d.style.outline="2px solid coral"}return u`<div>
    <style>
      .pour-track i {
        display:block; height:12px; background:teal;
        transform-origin:left; transform:scaleX(var(--progress, 1));
      }
    </style>
    <button @click=${i}>Add outlines</button>
    <button @click=${()=>t(e()%1+.25)}>Advance</button>
    ${s("inline()",u`<i ${o}></i>`)}
    ${s("String",u`<i style=${()=>"transform:"+n()}></i>`)}
    ${s("CSS variable",u`<i style=${()=>"--progress:"+e()}></i>`)}
    ${s("CSS variable via inline()",u`<i ${r}></i>`)}
    ${s("String tag · baseline",u`<i style=${ht`transform: scaleX(${e})`}></i>`)}
  </div>`}function po(){let[e,t]=l(25),n=()=>e()+"%",r=E({width:n,height:"16px",background:"teal"}),s=()=>"height:16px;background:teal;width:"+n(),i={current:null},a={current:null};function c(){for(let d of[i.current,a.current])if(d)d.style.outline="3px solid coral"}return u`
    <button @click=${c}>Add outlines</button>
    <button @click=${()=>t(e()%100+25)}>Pour</button>
    <p>inline · ${n}</p>
    <div class="pour-track">
      <div ref=${i} ${r}></div>
    </div>
    <p>Style string · ${n}</p>
    <div class="pour-track">
      <div ref=${a} style=${s}></div>
    </div>`}function fo(){let[e,t]=l("—");function n(o){if(!(o instanceof KeyboardEvent)||o.isComposing)return;if(!(o.currentTarget instanceof HTMLInputElement))return;if(o.key==="Enter")t(o.currentTarget.value);if(o.key==="Escape")o.currentTarget.value=""}return u`
    <label>Drink <input @keydown=${n} value="Mocha"></label>
    <p>Saved · ${e}</p>`}function ho(){let[e,t]=l(2),n=(i)=>Math.max(1,Math.min(6,Math.round(i))),o=S(e,t,{normalize:n});function r(i){let a=i.currentTarget;if(!(a instanceof HTMLInputElement))return;let c=a.valueAsNumber;if(!Number.isNaN(c))t(n(c));a.value=String(e())}function s(i){if(i instanceof KeyboardEvent&&i.key==="Enter"&&i.currentTarget instanceof HTMLInputElement)i.currentTarget.blur()}return u`
    <label>bind <input type="number" ${o}></label>
    <label>Manual <input type="number"
      .value=${e} @change=${r} @keydown=${s}></label>
    <p>Confirmed · ${e} ${()=>e()===1?"cup":"cups"}</p>
    <button @click=${()=>t(2)}>Reset to 2</button>`}function mo(){let[e,t]=l("");function n(o){if(o.currentTarget instanceof HTMLInputElement)t(o.currentTarget.value.toUpperCase())}return u`<label>Name <input @input=${n}></label>
    <p>Ticket · ${e}</p>`}function bo(){let[e,t]=l(!1);return u`<label>
    <input type="checkbox" ${S(e,t)}>
    Oat milk
  </label><strong>${()=>e()?"$5":"$4"}</strong>`}function go(){let[e,t]=l(2),n=S(e,t,{normalize:(o)=>Math.max(1,Math.min(6,Math.round(o)))});return u`<label>Cups
    <input type="number" ${n}>
  </label><p>Confirmed · ${e}</p>`}function yo(){let[e,t]=l(!1),[n,o]=l("Bar");function r(p){return u`<b>${p}</b>`}function s(p){return u`<p>Pickup ${()=>e()?r(p):"—"}</p>`}function i(p){return u`<div>${p()}</div>`}function a(p){return u`<p>Pickup ${()=>e()?p():"—"}</p>`}function c(p){return i(()=>a(()=>r(p)))}let d=()=>"Patio";return u`
    <button @click=${()=>t(!e())}>
      ${()=>e()?"Hide tickets":"Show tickets"}
    </button>
    <button @click=${()=>o(n()==="Bar"?"Window":"Bar")}>
      Move pickup
    </button>
    <b>Arguments</b>
    <div class="readouts">${s(n)}${s(d)}</div>
    <b>Closure</b>
    <div class="readouts">${c(n)}${c(d)}</div>
  `}function ko(){let[e,t]=l("Bar"),[n,o]=l(!0),[r,s]=l([1]),i=()=>n()?"Patio":e();function a(c){return M(r,(d)=>d,(d)=>u`
      <p>#${d} · ${c}
        <input aria-label="Ticket note" placeholder="Note">
      </p>`)}return u`
    <button @click=${()=>s.update((c)=>[...c,c.length+1])}>Add ticket</button>
    <button @click=${()=>t(e()==="Bar"?"Window":"Bar")}>Move bar</button>
    <button @click=${()=>o(!n())}>
      ${()=>n()?"Inherit bar":"Use patio"}
    </button>
    <div class="readouts"><b>Main</b>${a(e)}</div>
    <div class="readouts"><b>Annex</b>${a(i)}</div>`}function vo(){let e=["Tea","Chai","Latte"],[t,n]=l([]),o=()=>t().length===e.length,r=()=>t().length>0&&!o();function s(i){let a=()=>t().includes(i);function c(){n(a()?t().filter((d)=>d!==i):[...t(),i])}return u`<label><input type="checkbox"
      .checked=${a} @change=${c}> ${i}</label>`}return u`
    <label><input type="checkbox" .checked=${o}
      .indeterminate=${r}
      @change=${()=>n(o()?[]:e)}> Select all</label>
    ${e.map(s)}
    <p>${()=>t().length} selected</p>`}function $o(){let e=["Chai","Latte","Water","Tea","Mocha"],[t,n]=l(1),o=2,r=Math.ceil(e.length/2),s=R(()=>{let i=(t()-1)*2;return e.slice(i,i+2)});return u`
    <p>${()=>s().join(" · ")}</p>
    <button disabled=${()=>t()===1}
      @click=${()=>n(t()-1)}>Previous</button>
    <button disabled=${()=>t()===r}
      @click=${()=>n(t()+1)}>Next</button>
    <p>Page ${t} of ${r}</p>`}function wo(){let[e,t]=l("Ana"),[n,o]=l(e()),r=()=>e()!==n();function s(){let i=n().trim();t(i),o(i)}return u`
    <p>Ticket · ${e}</p>
    <label>Pickup name <input ${S(n,o)}></label>
    <button disabled=${()=>!r()||!n().trim()}
      @click=${s}>Save</button>
    <button disabled=${()=>!r()}
      @click=${()=>o(e())}>Discard</button>
    <p>${()=>r()?"Unsaved changes":"Saved"}</p>`}function To(){let[e,t]=l(null);return k(()=>{if(!e())return;let n=setTimeout(()=>t(null),2500);return()=>clearTimeout(n)}),u`
    <button @click=${()=>t({text:"Order saved"})}>Save order</button>
    <button @click=${()=>t({text:"Order sent"})}>Send order</button>
    <p role="status">${()=>e()?.text}</p>`}function xo(){let[e,t]=l(!0),n=[{id:1,cups:3},{id:2,cups:1},{id:3,cups:2}],o=R(()=>{let r=e()?1:-1;return[...n].sort((s,i)=>r*(s.cups-i.cups))});return u`
    <button @click=${()=>t(!e())}>
      ${()=>e()?"Largest first":"Smallest first"}
    </button>
    ${M(o,(r)=>r.id,(r)=>u`
      <label>#${()=>r().id} · ${()=>r().cups} cups
        <input placeholder="Order note">
      </label>`)}`}function So(){let[e,t]=l(3),[n,o]=l(5),[r,s]=l(""),i=0;return k(()=>s("Tea · "+e()+" / run "+ ++i)),u`<p>${r}</p>
    <button @click=${()=>o.update((a)=>a+1)}>Milk · ${n}</button>
    <button @click=${()=>t.update((a)=>a+1)}>Add tea</button>`}function Co(){let e=Array.from({length:100},(a,c)=>c),[t,n]=l(new Map(e.map((a)=>[a,0]))),o=e.map(()=>l(0));function r(a,c,d=!1){let p=0,f=0;for(let b of e){let y=()=>(p++,c(b)),v=d?R(y):y;k(()=>{v(),f++})}p=f=0;let[h,m]=l("—");return{row:u`<p>${a}<b>${h}</b></p>`,report(){m(p+" / "+f),p=f=0}}}let s=[r("Map signal",(a)=>t().get(a)),r("+ computed",(a)=>t().get(a),!0),r("Signal per key",(a)=>o[a][0]())];function i(a){let c=new Map(t());for(let d=0;d<a;d++){let p=c.get(d)+1;c.set(d,p),o[d][1](p)}n(c);for(let d of s)d.report()}return u`
    <b>100 products · restock how many?</b>
    ${[1,10,100].map((a)=>u`<button @click=${()=>i(a)}>${a}</button>`)}
    <p>Lookups / effect runs per click</p>
    <div class="readouts">${s.map((a)=>a.row)}</div>`}function Eo(){function e(s){let[i,a]=l(1);return{name:s,qty:i,add:()=>a.update((c)=>c+1)}}let[t,n]=l([e("Tea")]),o=()=>t().reduce((s,i)=>s+i.qty(),0),r=()=>n.update((s)=>s.length===1?[...s,e("Cake")]:s.slice(0,1));return u`<p>Items · ${o}</p>
    ${M(t,(s)=>s.name,(s)=>u`
      <button @click=${()=>s().add()}>
        + ${()=>s().name} · ${()=>s().qty()}
      </button>`)}
    <button @click=${r}>
      ${()=>t().length===1?"Add cake":"Remove cake"}
    </button>`}function Ro(){let[e,t]=l(null),[n,o]=l(!1),{state:r,retry:s}=bt(e,a,350);function i(){let c=r();switch(c.status){case"idle":return"Choose a walk";case"loading":return"Checking "+e()+"…";case"failed":return"Schedule unavailable";case"ready":return c.data+" seats across four Saturdays"}}return u`
    <label><input type="checkbox" ${S(n,o)}> Simulate offline</label>
    <p role="status">${i}</p>
    <button @click=${()=>t("ridge")}>Ridge</button>
    <button @click=${()=>t("lake")}>Lake</button>
    <button disabled=${()=>e()===null} @click=${s}>
      ${()=>r().status==="failed"?"Retry":"Refresh"}
    </button>
    <button disabled=${()=>e()===null} @click=${()=>t(null)}>Clear</button>`;async function a(c,d){if(n())throw Error("Offline");let p=await fetch("./samples/"+c+".json",{signal:d});if(!p.ok)throw Error("Unavailable");return(await p.json()).reduce((h,m)=>h+m.seats,0)}}function Ao(){let[e,t]=l(null),[n,o]=l("Idle");return k(()=>{let s=e();if(!s)return o("Idle");let i=new AbortController,a=i.signal;return o("Loading "+s.drink+"…"),r(a,s).then((c)=>{if(!a.aborted)o(c+" ready")},(c)=>{if(!a.aborted)o(String(c))}),()=>i.abort()}),u`
    <p role="status">${n}</p>
    <button @click=${()=>t({drink:"Latte"})}>Slow latte</button>
    <button @click=${()=>t({drink:"Tea"})}>Fast tea</button>
    <button @click=${()=>t({drink:"Tea",fail:!0})}>Fail</button>
    <button @click=${()=>t(null)}>Cancel</button>`;function r(s,i){return new Promise((a,c)=>{let d=setTimeout(()=>{if(i.fail)c(Error("Offline"));else a(i.drink)},i.drink==="Latte"?1800:350);s.addEventListener("abort",()=>{clearTimeout(d),c(s.reason)},{once:!0})})}}function Mo(){let[e,t]=l(null),[n,o]=l("Idle"),[r,s]=l("Idle");k(()=>{let p=e();if(!p)return;let f=!0;return p.then((h)=>{if(o(h),f)s(h)}),()=>{f=!1}});let[i,a]=l(!1),c;function d(){let p=Promise.withResolvers();t(p.promise),t(Promise.resolve("Tea")),c=()=>{p.resolve("Latte"),a(!1)},a(!0)}return u`
    <button disabled=${i} @click=${d}>Latte, then tea</button>
    <button disabled=${()=>!i} @click=${()=>c()}>
      Deliver late latte
    </button>
    <div class="readouts">
      <p>Unguarded <b>${n}</b></p>
      <p>With cleanup <b>${r}</b></p>
    </div>`}function Lo(){let e=Y("pickup",["Bar","Patio"]);function t(){return new URL(location.href).searchParams.get("manual")==="Patio"?"Patio":"Bar"}let[n,o]=l(t()),r=()=>o(t());window.addEventListener("popstate",r),w(()=>window.removeEventListener("popstate",r));function s(a){let c=new URL(location.href);if(a==="Bar")c.searchParams.delete("manual");else c.searchParams.set("manual",a);if(c.href!==location.href)history.pushState(history.state,"",c);r()}let i=(a)=>a==="Bar"?"Patio":"Bar";return u`
    <button @click=${()=>e.go(i(e.current()))}>Toggle queryParam</button>
    <button @click=${()=>s(i(n()))}>Toggle manual</button>
    <div class="readouts">
      <p>queryParam · pickup <b>${e.current}</b></p>
      <p>History · manual <b>${n}</b></p>
    </div>`}function Bo(){let[e,t]=l(!0);function n(){if(!e())throw Error("Printer offline");return"Ready"}function o(){try{return n()}catch(s){return String(s)}}function r(){return u`<input aria-label="Boundary draft" placeholder="Note">
      <p>${n}</p>`}return u`
    <button @click=${()=>t(!e())}>
      ${()=>e()?"Disconnect":"Reconnect"}
    </button>
    <div class="order-rows">
      <b>Local catch</b>
      <input aria-label="Local draft" placeholder="Note">
      <p>${o}</p>
    </div>
    <div class="order-rows">
      <b>Boundary</b>
      ${W(r,(s,i)=>u`
        <p>${String(s)}</p>
        <button @click=${i}>Retry</button>`)}
    </div>`}function Po(){let e=document.createElement("aside");e.append("Orders");function t(n){let[o,r]=l(!1);return k(()=>{if(!o())return;let s=document.createElement("div"),i=H(s,()=>u`<p>${n} ready</p>`);return e.append(s),()=>{i(),s.remove()}}),u`<button @click=${()=>r(!o())}>
      ${()=>o()?"Clear ":"Add "}${n}
    </button>`}return u`${t("Tea")}${t("Latte")}${e}`}function Oo(){let[e,t]=l(!1),o=N`<path d=${()=>e()?"M0 30 L35 4 L70 22":"M0 30 L35 24 L70 22"} />`,r=u`<path d="M0 30 L35 24 L70 22"></path>`;function s(i){return u`<svg viewBox="0 0 70 34" width="104"
      fill="none" stroke="teal" stroke-width="3">${i}</svg>`}return u`
    <button @click=${()=>t(!e())}>Toggle peak</button>
    <div class="readouts">
      <p>One HTML literal
        <svg viewBox="0 0 70 34" width="104"
          fill="none" stroke="teal" stroke-width="3">
          <path d="M0 30 L35 24 L70 22"></path>
        </svg>
      </p>
      <p>HTML fragment · blank ${s(r)}</p>
      <p>SVG fragment ${s(o)}</p>
    </div>`}function qo(){let[e,t]=l(10),n=N`<svg viewBox="0 0 80 60" width="104">
    <circle cx="40" cy="30" r=${e} fill="teal" />
  </svg>`;return u`
    <button @click=${()=>t(e()===25?10:e()+5)}>
      Grow · ${e}
    </button>
    <div class="readouts">
      <p>svg tag ${n}</p>
      <p>html + CSS
        <svg viewBox="0 0 80 60" width="104">
          <circle cx="40" cy="30" fill="teal"
            style=${()=>"r:"+e()+"px"} />
        </svg>
      </p>
    </div>`}function No(){let[e,t]=l(!1),o=N`<svg viewBox="0 0 80 40" width="160">
    <polyline points=${()=>e()?"0,36 40,6 80,20":"0,36 40,30 80,20"} fill="none" stroke="teal" stroke-width="3" />
  </svg>`;return u`${o}
  <button @click=${()=>t(!e())}>Toggle rush</button>`}var kt=[["Reactivity",["signal","computed","effect","batch"]],["Rendering",["html","render","each"]],["Lifecycle",["onCleanup","onMount","onUpdate"]],["Forms & presentation",["bind","css","svg"]],["Styling helpers",["classes","inline"]],["Navigation & recovery",["queryParam","boundary"]]],vt={signal:["countCups","A signal stores a value. Read it with count() and change it with setCount(value).","Click to add a cup. Passing count to the template keeps the number live."],computed:["bill","A computed value caches a calculation and updates when its inputs change.","Add a latte. The total follows the quantity."],effect:["meter","An effect runs immediately and repeats when a value it reads changes.","Pour to change the level. The effect updates the browser’s progress bar."],batch:["groupChanges","A batch lets an effect see two changes together, after both writes finish.","Move the cup from shelf to tray. Without batch, the inventory check runs after the shelf empties but before the tray fills. It raises a false alarm. Both runs finish with one cup on the tray."],html:["hello","An HTML template creates a view. Use ${…} to insert a value or a live getter.","The name goes into the text of the strong element."],render:["mounting","Render mounts a view in a DOM element and returns a function that removes it.","Unmount the order. Reset brings it back."],each:["addRow","Each renders a list and uses a unique key to keep each row with its item.","Add a ticket. Existing rows keep their DOM nodes."],onCleanup:["cleanup","Register work to run when a view closes or an effect ends its current run.","Start the timer, then pause. Removing Timer stops its interval."],onMount:["width","Run once after rendering, unless the view closes first. Attach the container before measuring layout.","Resize the window and reset to measure the paragraph again."],onUpdate:["previous","Run after a getter changes, skipping the initial value. Only the getter is tracked. The callback receives the new and previous values.","Add a cup to see both quantities."],bind:["nameField","Bind keeps a form field and a signal in sync in both directions.","Edit the name to change the greeting."],css:["greenText","A CSS template creates a rule you can attach to an element.","Only the paragraph gets the rule."],svg:["circle","An SVG template creates vector graphics, including standalone shapes.","The circle sits at the center of a 64-pixel square."],classes:["flags","Combine a base class with extra classes controlled by flags.","Mark the order paid. The paid class turns the label green."],inline:["typeSize","An inline style object sets individual CSS properties on an element.","The paragraph uses the font size from the object."],queryParam:["shops","Keep a selection in the URL across reloads and browser navigation. Share one instance per key.","Choose Park, then go back. Market is the default."],boundary:["retryButton","A boundary replaces a failing view with a fallback and lets you retry.","Jam the printer. Retry creates a fresh button."]},Ne=[["State & calculations",[["cups","cups","Reset a counter","Add two cups, then clear the order. The buttons only change the number. The text follows it."],["toggle","toggle","Toggle a value","Switch the drink twice. set.update receives the latest value, so the button needs no separate copy of the temperature."],["undo","editHistory","Undo and redo","Choose Latte, then Chai. Undo twice and redo once. Choosing a new drink after undo discards the old future. Keeping the cursor and history in one signal prevents inconsistent reads."],["tea-stock","teaStock","Track separate values","Restock milk. The tea effect stays quiet because it reads only the tea signal. Use separate signals when values change independently."],["local-state","menu","Independent counters","Vote for each drink. Each call to Drink creates a separate signal, so the two buttons count independently."],["shared-tills","counters","Shared counters","Bar and Window receive the same getter and add action. Open Patio, sell a cup and reopen it. Its independent till survives because the parent created it before showing the counter."],["cart-signals","cartSignals","Shopping cart","Add cups of tea, add cake, then remove it. The array signal holds membership. Each product owns its quantity, so adding tea leaves the array alone. Removing cake and adding it again starts a fresh quantity."],["stock-signals","stockSignals","Inventory by product","Restock one product, then all 100. Replacing a Map makes every reader check its value. A computed lookup skips unchanged effects. A signal per product skips unrelated lookups too. Counts exclude setup and measure observer work per click."],["equality","equality","Skip equal totals","Count to five. The effect runs at setup and when the third cup fills the tray. Cups four and five leave the answer unchanged."],["together","together","Count effect runs","Both buttons add two cups. Compare the run counter. Two direct writes cause two runs, while a batch causes one."],["compare-batch","compareBatch","Consistent totals","Move a cup in either direction. The total should always be six. Two writes briefly tell an effect that a cup vanished or appeared. A batch defers effects until both writes finish. Replacing one object also works when the values belong together."]]],["Components & layout",[["composition","functionCard","Compose a card","Call Card inside an HTML slot. Quantity and Total both receive the count getter, so adding a cup updates both views. PascalCase makes components easy to spot among getters and actions."],["jsx","jsxCard","Named JSX","Try Gift and Add cup. Choose Show JS to see the component calls Bun generates, or Full code to see the helper."],["slots","slots","Named slots","Ticket is a plain function. It decides where the button appears. Its caller supplies a function that creates the button and owns the ticket number."],["share-state","shareState","Pass state down","Show the tickets and move pickup. Both layouts update the first ticket. Passing a function through a slot lets the intermediate layout stay independent of the station."],["prop-trap","setupTrap","Keep local state","Type oat in both fields and change the drink. Reading drink() in the outer getter runs Editor again and resets its local signal. Passing drink lets the label update without repeating setup. Even the first input can keep its DOM node and lose its draft."],["lazy-child","lazyChild","Lazy children","Customize, add a shot, close and reopen. Passing Details as a function delays setup until the drawer opens. Closing disposes its work and reopening starts a new count. Move the signal above Details to keep the count."],["notification-shelf","notificationShelf","Notification shelf","Add both drinks, then clear just the tea. Each alert owns a small container. Disposing one leaves the Orders heading and the other drink intact."]]],["Conditional views",[["live","live","Live text and snapshots","Advance the ticket. Calling n() captured one number during setup. Passing n lets the template read it again."],["conditional","note","Show a field","Return a template to show the field and null to remove it. Type a note, discard it and reopen. Keep the draft in an outer signal if it should survive."],["stable-condition","stableCondition","Preserve a draft","Type a note and add a cup. The editor depends only on whether the order has any cups, so it stays mounted. Reading cups() directly in the condition would reset the local draft on every change. Empty the order and add a cup to get a fresh editor."],["match","orderMatch","Match a union","This guide helper uses computed to select a case. Add a minute to keep your note, then choose Ready and Brew to start fresh. TypeScript checks every case and narrows each getter. Full code includes the helper."],["reactive-html","reactiveHTML","Swap views","An ordinary TypeScript switch returns different templates. Type a note and add a minute twice. The handler reads the latest time and the note survives. Ready switches templates. Brew creates a fresh input."],["template-reuse","templateReuse","Reuse an input","Type a note into each box and add a minute. Replacing the DOM loses the note. The same template at the same position keeps it. Mark ready and brew again to see both views reset."]]],["Lists & tables",[["tickets","tickets","Add and remove rows","Add tickets and serve one in the middle. Only that ticket disappears. The surviving IDs stay the same."],["filter-menu","filterMenu","Filter a menu","Search for tea, then try coffee and clear the field. Derive the count and list from one filtered result. Keeping only the search text in state means there’s no second list to synchronize."],["paginate","pagedOrders","Paginate orders","Go to the last page. Only one order remains and Next becomes unavailable. Store just the page number and derive the slice of orders."],["sort","sortOrders","Sort editable rows","Write a note on the smallest order, then put the largest first. Sorting a copy preserves the original data. Keying by ID moves the input with its order."],["reorder","reorder","Reorder tickets","Type a drink next to Ana, then reverse the queue. The drink stays with Ana while the position number changes."],["list-identity","positionTrap","Positional identity","Type a drink for Ana and reverse the queue. The input stays in the first position and now belongs to Bo. Both rows come from the same template."],["compare-lists","compareLists","Keep row state","In both lists, type Oat for Ana and add a cup to her order. Reverse the queue. With .map(), the note stays in the first input and all cup counts reset. With each, both follow Ana. Serve the first order and compare the cleanup counts."],["row-moves","rowMoves","Count DOM moves","Try Last to first. The backward scan moves five rows to get the last one to the front. Each keeps the longest group already in relative order and moves just one row. Try the opposite direction, then Reverse. Counts are per action."],["order-tree","orderTree","Nested drafts","Give Tea a note and reverse the queue. Queue owns the ordering, Ticket owns the layout and Notes owns each draft. The key keeps the field with its drink. Here drink names are unique. In a real queue use an order ID."],["nested-stations","nestedStations","Override a station","Type a note in the Annex, then choose Inherit bar and Move bar. Existing rows keep their notes. Add another ticket. Both old and new rows read the same station getter, which can override the main value."]]],["Forms & keyboard",[["shared-validation","sharedValidation","Share a validation rule","Type one letter, then two. The browser, the hint and the button share one computed error. Clear the field and the hint disappears, but the button stays disabled."],["review-order","reviewOrder","Review an order","Enter a name and review the order. Switch to delivery and add an address. Each edit creates a new draft, so the old review no longer counts. Confirm to save the order, or reset just the draft."],["input","listen","Read an input","Type a lowercase name. Check currentTarget before reading the input. The ticket uses uppercase while the field keeps the original text."],["greeting","greeting","Fill a field","Type a pickup name, then use Sam. Notice how the button updates the same field you just edited."],["pickup-field","pickupField","Lock a field","Edit the pickup name, then lock it. The checkbox updates a boolean signal that disables both the text field and the button. Unlock it and select the name using the DOM reference."],["stock","stock","Disable a button","Sell the last item. A boolean getter adds disabled when true and removes it when false. ARIA attributes retain the text true or false."],["property","property","Checkbox properties","Toggle the temperature. The dot writes directly to the checkbox’s current checked property, even though the checkbox itself is disabled."],["check","check","Bind a checkbox","Toggle oat milk. A checkbox uses its boolean checked property, so the price follows a true or false choice."],["select-all","bulkSelect","Select all","Select one drink to see the mixed state. Select all, then clear all. Derive both checkbox properties from the selection so they never drift apart."],["number","number","Numeric input","Enter 12, then leave the field. Numeric drafts commit on change. Normalization limits the order to six cups."],["compare-binding","compareBinding","Validate a number","Both fields share one quantity. Enter 12 and leave the field to cap it at six. Try 12 again, then clear the field and leave it. Even when the signal stays at six, both inputs must restore six."],["edit-draft","editDraft","Save or discard","Edit the name and discard it. Then save a different name. The ticket only reads the committed value. The draft lets you cancel changes and block empty names."],["compare-events","keyboardSave","Enter and Escape","Edit the drink and press Enter to save. Escape clears only the field. Check the event and element types before using key and value. For a touch-friendly version with a Save button, see Keyboard shortcuts under bind."],["shortcuts","shortcuts","Keyboard shortcuts","Type a note and press Enter or Save. Escape clears the draft. Both ways of saving read the same signal, so the keyboard handler only needs the key."],["debounce","debounce","Debounce edits","Type quickly, then pause. Each keystroke cancels the previous timer before starting a new one. Only the settled note is saved."]]],["Requests & timers",[["latest-request","checkDepartures","Retry a request","Pick Ridge, then Lake. Only the latest schedule counts. Turn on Simulate offline, refresh, then turn it off and retry. Clear cancels the request. Full code shows the guide’s latestRequest helper built from effect, computed and signal. Counts come from sample schedules."],["live-fetch","fetchCustomer","Live fetch queue","Queue 10 loads one user at a time. Burst 10 starts five pairs. The second request in each pair triggers cleanup and cancels the first. The log keeps the last 12 attempts. Average time and JSON bytes cover all successful responses since reset, measured through body download and before parsing."],["request-lifecycle","requestLifecycle","Cancel requests","Choose Slow latte, then Fast tea. The request signal starts a new effect run. Cleanup aborts the old request, and both callbacks check for cancellation before updating the screen. Try Fail, then Fast tea to retry. Cancel clears the selection. Full code includes the simulated server."],["late-reply","lateReply","Ignore stale replies","Choose tea after latte, then deliver the latte late. When work cannot be cancelled, cleanup can still mark the previous reply as stale. Only the guarded display keeps the newer choice."],["pending-ticket","pendingTicket","Avoid cancellation","Issue a ticket, then switch stations. The guarded effect cancels before it checks the ID. If you issue the ticket, save the station with it. If you only receive an ID, onUpdate can read the station without subscribing to it."],["notice","temporaryNotice","Timed notice","Save an order and send it a second later. Each notice gets a full 2.5 seconds because cleanup cancels the previous timeout. A fresh object restarts the timer even when the text repeats."],["returned-timer","returnedTimer","Timer cleanup","Try the same steps. Both timers stop. The experimental returning helper waits for setup to return a view and cleanup together. Open Full code to see how it works."]]],["DOM & cleanup",[["ref","focus","Focus a field","Pass a plain object to the ref attribute. Select order uses field.current to highlight the drink. Remove the input to clear the reference, then restore it to connect a new field."],["measure","measure","Measure a ticket","Mount the ticket. Resize the window, close it and mount again to read a fresh width. This is a one-time measurement."],["element-callback","elementCallback","Focus after insertion","Edit the note. A guide-only helper combines the ref attribute and onMount to focus the field and start a timer. Close it to stop the timer."],["mount-timing","mountTiming","Cancel a mount","Mount the ticket. The effect runs before insertion, while the three deferred callbacks can measure its width. Now mount and remove it in the same turn. The raw microtask still runs on a detached node. The guard and onMount both skip it. For a one-off measurement the guard suffices. onMount also owns cleanup returned by the callback and preserves the diagnostic path and error boundary."],["view-cleanup","cleanupLifetime","View and effect cleanup","Open a ticket, rename it twice, then close. The effect cleans up its previous run on every rename. The view stays alive until Close. Return cleanup for work tied to a run. Register onCleanup for work tied to the whole view."],["failed-setup","failedSetup","Failed setup","Both printers subscribe before their views throw. Send an order after failure. The first listener was already registered for cleanup. The second never returned its cleanup, so it still receives the order. Each test uses a fresh local event source."],["snapshot","snapshot","Stamp a ticket","Switch stations. The ticket keeps its original stamp because only ticket is watched. Issue the next ticket to sample the current station."],["compare-updates","stampComparison","Watch one value","Issue a ticket, then switch stations. The effect reads both values and updates the display. The printed ticket keeps its original station until another ticket is issued."]]],["Styling & themes",[["live-badge","liveBadge","Status badge","Toggle the order state. The same rule colors the badge and its dot. Only the values change. Keep selectors and property names static, and include units in the getter."],["compare-classes","compareClasses","Toggle classes","Toggle any combination of flags. Both tickets get the same class names. The helper handles filtering and joining. For a single flag, a conditional string is enough."],["style","fill","Share style objects","Pour from the pitcher into the cup. Both bars share the same shape through ...bar. Each width getter drives both the bar and its label. Spread copies the properties, so call inline() on the new object to make it attachable."],["compare-styles","compareStyles","Change one style","Add outlines, then pour. The helper updates width alone. The string replaces the entire inline style, so the second outline disappears. A CSS class would keep both outlines safe if you control the styling."],["css-tag","reactiveCss","Live CSS rules","Advance one ticket and toggle Urgent. Both bars follow their own getters. Hover over the second bar for a rule on a child element. The tag shares one stylesheet and keeps values local to each ticket. Remove both orders to release the rule. TypeScript checks the getters. Run bun run check:css to check property names and static values."],["inline-styles","progressStyles","Progress bars","Add outlines, then advance the bars. Only inline() edits one property and preserves the outline. A custom property can be written either way. The guide-only inlineCss tag returns a string and accepts numeric getters. Full code includes its implementation."],["css-theme","cssTheme","Theme colors","Switch the theme, override the annex and switch again. Only Main follows the parent now. Inherit theme removes the local custom property so the browser resumes inheritance."],["css-container","responsiveTicket","Container queries","Narrow the ticket without resizing your window. The button simulates a narrower parent. CSS decides when the price moves below the name. No resize listener is needed."],["local-rules","scopedRules","Local rules","Advance one order. All three meters use the same CSS variable. A stylesheet names the class globally. Native @scope limits the rule to this view in supporting browsers. The css tag shares one rule and puts the live width in a custom property on each meter. Include the unit in the value. Full code shows how."],["dual-css","dualCss","Style precedence","Change the rule to green. Only the first sample changes. Both brown samples have an inline background that wins over the normal rule in either attachment order. Remove inline to reveal the latest rule."],["bare-ticket","bareTicket","Combine styles","Click Brewing on one ticket. Two attachments share the button. inline() rounds it and css supplies the live color. Open Extras to see a nested button that gets neither. Use separate attachments for distinct properties."],["sheet-ticket","sheetTicket","Scope a stylesheet","Open Extras and click Brewing. The sheet targets every button inside that ticket, even buttons created later by another template. Try Direct children only to exclude the nested button while preserving ticket state. Attach the rule to the common parent."]]],["Charts & graphics",[["geometry","geometry","Resize a circle","Grow the radius. The circle stays centered because only r changes."],["spark","spark","Line chart","Toggle the rush. A new list of points moves the middle of the line without rebuilding the chart."],["svg-fragments","svgFragments","Compose SVG paths","The first two rows use identical static path data. Only the first path was parsed inside an SVG. Inserting an HTML path into an SVG later leaves it blank. Toggle the peak. The independently created svg fragment renders and stays live."],["svg-tag","svgTemplates","Animate geometry","Grow both circles. The svg tag binds the radius directly. The html version uses a CSS property, which only works for geometry exposed to CSS. SVG slots share the HTML template engine and check dynamic attribute names at runtime."]]],["Navigation & errors",[["compare-query-param","compareQueryParam","Browser history","Toggle queryParam and then manual. Each writes its own query parameter. Go Back twice and Forward twice, or reload. Both versions follow the URL. Choosing Bar removes that parameter."],["recovery","recovery","Retry a printer","Jam the printer, then add a latte. The order still works. Retry the printer to see the current total."],["compare-boundary","compareBoundary","Catch view errors","Type a note in each field. Disconnect, reconnect, then retry. A catch inside the status getter keeps its input and recovers automatically. The boundary replaces the failed view. Retry creates a fresh field."]]]],He=Ne.flatMap(([e,t])=>t.map(([n,o,r,s])=>({category:e,slug:n,demo:o,title:r,hint:s}))),Z=new Map(He.map((e)=>["#"+e.slug,e]));Z.set("#compare-context",Z.get("#share-state"));Z.set("#compare-refs",Z.get("#ref"));var me={countCups:"const [count, setCount] = signal(0)\nreturn html`<button @click=${() => setCount(count() + 1)}>\n  Cups · ${count}\n</button>`",bill:"const [qty, set] = signal(1)\nconst total = computed(() => qty() * 4)\nreturn html`<strong>Total · $${total}</strong>\n  <button @click=${() => set(qty() + 1)}>\n    Add latte · ${qty} in cart\n  </button>`",meter:`const [level, set] = signal(1)
const gauge = document.createElement("progress")
gauge.max = 4
effect(() => { gauge.value = level() })
return html\`\${gauge}
  <button @click=\${() => set((level() + 1) % 5)}>
    Pour · \${level} / 4
  </button>\``,groupChanges:`function trial() {
  const [shelf, setShelf] = signal(1)
  const [tray, setTray] = signal(0)
  const log = document.createElement("ol")
  effect(() => {
    const row = document.createElement("li")
    row.textContent = \`Shelf \${shelf()} · Tray \${tray()}\`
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
return html\`
  <button @click=\${transfer} disabled=\${done}>Move one cup</button>
  <div>Without batch\${direct.log}</div>
  <div>With batch\${grouped.log}</div>\``,hello:'const name = "Sam"\nreturn html`<strong>Hello, ${name}!</strong>`',mounting:'const root = document.createElement("div")\nconst stop = render(root, () => html`<p>Order mounted</p>`)\nonCleanup(stop)\nreturn html`${root}<button @click=${stop}>Unmount</button>`',addRow:"const [ids, setIds] = signal([1, 2])\nconst add = () => setIds([...ids(), ids().length + 1])\nreturn html`<button @click=${add}>Add ticket</button>\n  ${each(ids, id => id, id => html`<p>Ticket ${id}</p>`)}`",cleanup:`const [open, set] = signal(false)
const [seconds, tick] = signal(0)
function Timer() {
  const id = setInterval(() => tick.update(n => n + 1), 1000)
  onCleanup(() => clearInterval(id))
  return html\`<p>Brewing…</p>\`
}
return html\`<strong>\${seconds}s</strong>
  <button @click=\${() => set(!open())}>
    \${() => open() ? "Pause" : "Start"}
  </button>
  \${() => open() ? Timer() : null}\``,width:'const box = document.createElement("p")\nonMount(() => { box.textContent = box.offsetWidth + " px" })\nreturn html`${box}`',previous:`const [qty, set] = signal(1)
const [message, show] = signal("No edits yet")
onUpdate(qty, (now, before) => {
  show("Changed from " + before + " to " + now)
})
return html\`<p>\${message}</p>
  <button @click=\${() => set(qty() + 1)}>Add a cup</button>\``,nameField:'const [name, setName] = signal("Sam")\nreturn html`<label>Name <input ${bind(name, setName)}></label>\n  <p>Hello, ${name}!</p>`',greenText:"const label = css`color: teal; font-weight: bold;`\nreturn html`<p ${label}>Ready for pickup</p>`",circle:'return svg`<svg width="64" height="64" aria-label="Teal dot">\n  <circle cx="32" cy="32" r="24" fill="teal" />\n</svg>`',flags:'const [paid, set] = signal(false)\nreturn html`<p class=${classes("demo-tag", { paid })}>Latte · $4</p>\n  <button @click=${() => set(!paid())}>\n    ${() => paid() ? "Undo" : "Mark paid"}\n  </button>`',typeSize:'const text = inline({ fontSize: "24px" })\nreturn html`<p ${text}>Order ready</p>`',shops:'const shop = queryParam("shop", ["Market", "Park"])\nreturn html`<p>Pickup · ${shop.current}</p>\n  <button @click=${() => shop.go("Market")}>Market</button>\n  <button @click=${() => shop.go("Park")}>Park</button>`',retryButton:'function Printer() {\n  const jam = () => { throw Error("Paper jam") }\n  return html`<button @click=${jam}>Jam printer</button>`\n}\nreturn boundary(Printer, (error, retry) => html`\n  <p>${String(error)}</p><button @click=${retry}>Retry</button>`)',cups:"const [cups, set] = signal(1)\nconst add = () => set(cups() + 1)\nconst clear = () => set(0)\nreturn html`<strong>Cups · ${cups}</strong>\n  <button @click=${add}>Add a cup</button>\n  <button @click=${clear}>Clear</button>`",toggle:'const [iced, set] = signal(false)\nconst flip = () => set.update(was => !was)\nreturn html`<p>${() => iced() ? "Iced" : "Hot"} latte</p>\n  <button @click=${flip}>Switch temperature</button>`',editHistory:`const [edits, set] = signal({ values: ["Tea"], at: 0 })
const drink = () => edits().values[edits().at]

function choose(value: string) {
  if (value === drink()) return
  const { values, at } = edits()
  set({ values: [...values.slice(0, at + 1), value], at: at + 1 })
}
function move(step: number) {
  set.update(h => ({ ...h, at: h.at + step }))
}
return html\`
  <strong>\${drink}</strong>
  <button @click=\${() => choose("Latte")}>Latte</button>
  <button @click=\${() => choose("Chai")}>Chai</button>
  <button disabled=\${() => !edits().at}
    @click=\${() => move(-1)}>Undo</button>
  <button disabled=\${() => edits().at === edits().values.length - 1}
    @click=\${() => move(1)}>Redo</button>
  <p>History · \${() => edits().values.join(" → ")}</p>\``,teaStock:`const [tea, addTea] = signal(3)
const [milk, addMilk] = signal(5)
const [log, show] = signal("")
let runs = 0
effect(() => show("Tea · " + tea() + " / run " + ++runs))
return html\`<p>\${log}</p>
  <button @click=\${() => addMilk.update(n => n + 1)}>Milk · \${milk}</button>
  <button @click=\${() => addTea.update(n => n + 1)}>Add tea</button>\``,menu:'function Drink(name: string) {\n  const [qty, set] = signal(0)\n  return html`<button @click=${() => set(qty()+1)}>\n    ${name} · ${qty}\n  </button>`\n}\nreturn html`${Drink("Latte")} ${Drink("Tea")}`',counters:`function till() {
  const [read, set] = signal(0)
  return { read, add: () => set.update(n => n + 1) }
}
const main = till()
const [open, toggle] = signal(false)
const patio = till()

function Counter(name: string, { read, add }: ReturnType<typeof till>) {
  return html\`<button @click=\${add}>
    \${name} · \${read}
  </button>\`
}

return html\`
  <p>Main till · \${main.read} cups</p>
  \${Counter("Bar", main)} \${Counter("Window", main)}
  <hr>
  <button aria-pressed=\${open} @click=\${() => toggle(!open())}>
    \${() => open() ? "Close patio" : "Open patio"}
  </button>
  \${() => open() ? Counter("Patio", patio) : null}
\``,cartSignals:`function product(name: string) {
  const [qty, set] = signal(1)
  return { name, qty, add: () => set.update(n => n + 1) }
}

const [cart, setCart] = signal([product("Tea")])
const total = () => cart().reduce((sum, item) => sum + item.qty(), 0)
const toggleCake = () => setCart.update(items =>
  items.length === 1 ? [...items, product("Cake")] : items.slice(0, 1)
)

return html\`<p>Items · \${total}</p>
  \${each(cart, item => item.name, read => html\`
    <button @click=\${() => read().add()}>
      + \${() => read().name} · \${() => read().qty()}
    </button>\`)}
  <button @click=\${toggleCake}>
    \${() => cart().length === 1 ? "Add cake" : "Remove cake"}
  </button>\``,stockSignals:`const ids = Array.from({ length: 100 }, (_, i) => i)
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
    row: html\`<p>\${name}<b>\${counts}</b></p>\`,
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

return html\`
  <b>100 products · restock how many?</b>
  \${[1, 10, 100].map(n =>
    html\`<button @click=\${() => restock(n)}>\${n}</button>\`)}
  <p>Lookups / effect runs per click</p>
  <div class="readouts">\${tests.map(test => test.row)}</div>\``,equality:`const [cups, set] = signal(0)
const full = computed(() => cups() >= 3)
const [status, show] = signal("")
let runs = 0
effect(() => show((full() ? "Full" : "Room") + " · Runs " + ++runs))
return html\`<p>\${status}</p>
  <button @click=\${() => set.update(n => n+1)}>Cups · \${cups}</button>\``,together:`const [n, set] = signal(0)
const [log, show] = signal("")
let runs = 0
effect(() => show(n() + " cups · " + ++runs + " runs"))
function pair() {
  set(n() + 1)
  set(n() + 1)
}
return html\`<p>\${log}</p>
  <button @click=\${pair}>Two writes</button>
  <button @click=\${() => batch(pair)}>Batched</button>\``,compareBatch:`// Six cups move between the shelf and the order.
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

return html\`
  <p>Shelf · \${() => state().stock} / Order · \${() => state().order}</p>
  <button @click=\${() => transfer(1)}
    disabled=\${() => !state().stock}>Add cup</button>
  <button @click=\${() => transfer(-1)}
    disabled=\${() => !state().order}>Return cup</button>
  <b>Totals seen by each effect</b>
  <div class="readouts">
    <p>Two writes <b>\${direct.log}</b></p>
    <p>With batch <b>\${grouped.log}</b></p>
    <p>One object <b>\${single.log}</b></p>
  </div>\``,functionCard:`const [count, set] = signal(1)
const add = () => set(count() + 1)

return html\`
  <div class="pickup-board">
    <small>Pickup · 42</small>
    \${Card({
      title: "Honey latte",
      children: Quantity({ count, add }),
      footer: Total({ count }),
    })}
  </div>\`

// Study helpers
function Card(props: { title: string, children: View, footer?: View }) {
  const [gift, toggle] = signal(false)
  return html\`<article class="order-study">
    <header><b>\${props.title}</b>
      <button @click=\${() => toggle(!gift())} aria-pressed=\${gift}>
        \${() => gift() ? "Gift ✓" : "Gift"}
      </button>
    </header>
    \${props.children}
    \${props.footer}
  </article>\`
}

function Quantity({ count, add }: { count: () => number, add: () => void }) {
  return html\`<div><span>Cups · \${count}</span>
    <button @click=\${add}>Add cup</button>
  </div>\`
}

function Total({ count }: { count: () => number }) {
  return html\`<footer>Total <b>\${() => "$" + count() * 4}</b></footer>\`
}`,jsxCard:`const [count, set] = signal(1)
const add = () => set(count() + 1)

const order = (
  <Card title="Honey latte" footer={<Total count={count} />}>
    <Quantity count={count} add={add} />
  </Card>
)

return html\`
  <div class="pickup-board">
    <small>Pickup · 42</small>
    \${order}
  </div>\`

// Study helpers
function Card(props: { title: string, children: View, footer?: View }) {
  const [gift, toggle] = signal(false)
  return html\`<article class="order-study">
    <header><b>\${props.title}</b>
      <button @click=\${() => toggle(!gift())} aria-pressed=\${gift}>
        \${() => gift() ? "Gift ✓" : "Gift"}
      </button>
    </header>
    \${props.children}
    \${props.footer}
  </article>\`
}

function Quantity({ count, add }: { count: () => number, add: () => void }) {
  return html\`<div><span>Cups · \${count}</span>
    <button @click=\${add}>Add cup</button>
  </div>\`
}

function Total({ count }: { count: () => number }) {
  return html\`<footer>Total <b>\${() => "$" + count() * 4}</b></footer>\`
}

// Guide-only classic JSX factory. Templates still create the DOM.
function compose<P>(part: (props: P) => View, props: P, child?: View) {
  return part(child === undefined ? props : { ...props, children: child })
}

declare namespace compose {
  namespace JSX {
    type Element = View
    interface ElementChildrenAttribute { children: unknown }
    interface IntrinsicElements {}
  }
}`,slots:'const [n, set] = signal(1)\nconst Ticket = (\n  title: string, slots: { body: () => View }\n) => html`<b>${title}</b> ${slots.body()}`\nreturn Ticket("Pickup", {\n  body: () => html`<button @click=${() => set(n() + 1)}>\n    Call ticket ${n}\n  </button>`,\n})',shareState:`const [open, toggle] = signal(false)
const [location, move] = signal("Bar")
type Station = () => string

// Pass the dependency through the panel.
function Ticket(read: Station) {
  return html\`<b>\${read}</b>\`
}
function Panel(read: Station) {
  return html\`<p>Pickup \${() => open() ? Ticket(read) : "—"}</p>\`
}

// Pass ready-to-use content through ordinary layout functions.
function Wrapper(content: () => View) {
  return html\`<div>\${content()}</div>\`
}
function Slot(content: () => View) {
  return html\`<p>Pickup \${() => open() ? content() : "—"}</p>\`
}
function Counter(read: Station) {
  return Wrapper(() => Slot(() => Ticket(read)))
}

const patio = () => "Patio"
return html\`
  <button @click=\${() => toggle(!open())}>
    \${() => open() ? "Hide tickets" : "Show tickets"}
  </button>
  <button @click=\${() => move(location() === "Bar" ? "Window" : "Bar")}>
    Move pickup
  </button>
  <b>Arguments</b>
  <div class="readouts">\${Panel(location)}\${Panel(patio)}</div>
  <b>Closure</b>
  <div class="readouts">\${Counter(location)}\${Counter(patio)}</div>
\``,setupTrap:`const [drink, change] = signal("Tea")
function Editor(label: string | (() => string)) {
  const [note, edit] = signal("")
  return html\`<label>\${label}
    <input placeholder="Milk preference" \${bind(note, edit)}>
  </label>\`
}

return html\`
  <button @click=\${() => change(drink() === "Tea" ? "Latte" : "Tea")}>
    Change drink
  </button>
  <div class="study-row">
    <b>Rebuild</b>\${() => Editor(drink())}
  </div>
  <div class="study-row">
    <b>Pass getter</b>\${Editor(drink)}
  </div>\``,lazyChild:`const [open, toggle] = signal(false)
const [stops, record] = signal(0)

function Details() {
  const [shots, set] = signal(1)
  onCleanup(() => record.update(n => n + 1))
  return html\`<button @click=\${() => set(shots() + 1)}>
    Add shot · \${shots}
  </button>\`
}

function Drawer(body: () => View) {
  return html\`
    <button @click=\${() => toggle(!open())}>
      \${() => open() ? "Close" : "Customize"}
    </button>
    \${() => open() ? body() : null}\`
}

return html\`
  \${Drawer(Details)}
  <p>Details cleaned up · \${stops}</p>\``,notificationShelf:`const shelf = document.createElement("aside")
shelf.append("Orders")

function AlertButton(drink: string) {
  const [active, set] = signal(false)
  effect(() => {
    if (!active()) return
    const host = document.createElement("div")
    const dispose = render(host, () => html\`<p>\${drink} ready</p>\`)
    shelf.append(host)
    return () => {
      dispose()
      host.remove()
    }
  })
  return html\`<button @click=\${() => set(!active())}>
    \${() => active() ? "Clear " : "Add "}\${drink}
  </button>\`
}

return html\`\${AlertButton("Tea")}\${AlertButton("Latte")}\${shelf}\``,live:"const [n, set] = signal(1)\nreturn html`<p>At setup · ${n()}</p>\n  <p>Live · ${n}</p>\n  <button @click=${() => set(n() + 1)}>Next ticket</button>`",note:'const [open, set] = signal(false)\nreturn html`<button @click=${() => set(!open())}>\n    ${() => open() ? "Discard" : "Add note"}\n  </button>\n  ${() => open() ? html`<input aria-label="Note" placeholder="Note">` : null}`',stableCondition:`const [cups, set] = signal(1)
const visible = computed(() => cups() > 0)
function Editor() {
  const [note, edit] = signal("")
  return html\`<input aria-label="Order note" placeholder="Order note"
    \${bind(note, edit)}>\`
}
return html\`<p>Cups · \${cups}</p>
  <button @click=\${() => set.update(n => n + 1)}>Add cup</button>
  <button @click=\${() => set(0)}>Empty</button>
  \${() => visible() ? Editor() : null}\``,orderMatch:`type Order =
  | { kind: "brewing", minutes: number }
  | { kind: "ready", shelf: string }
  | { kind: "failed", reason: string }

const [order, set] = signal<Order>({ kind: "brewing", minutes: 2 })
const status = match(order, {
  brewing: read => html\`
    <p>Ready in \${() => read().minutes} min</p>
    <input placeholder="Barista note" aria-label="Barista note">
    <button @click=\${() => set({
      kind: "brewing", minutes: read().minutes + 1,
    })}>Add a minute</button>\`,
  ready: read => html\`<p>Pick up at \${() => read().shelf}</p>\`,
  failed: read => html\`<p>\${() => read().reason}</p>\`,
})

const brew = () => set({ kind: "brewing", minutes: 2 })
const ready = () => set({ kind: "ready", shelf: "Shelf B" })
const fail = () => set({ kind: "failed", reason: "Out of milk" })
return html\`<div>\${status}</div>
  <button @click=\${brew}>Brew</button>
  <button @click=\${ready}>Ready</button>
  <button @click=\${fail}>Fail</button>\`

// Guide helper
function match<T extends { kind: string }>(
  read: () => T,
  cases: { [K in T["kind"]]: (current: () => Extract<T, { kind: K }>) => View },
) {
  const selected = computed(() => read().kind as T["kind"])
  return html\`\${() => {
    const kind = selected()
    const current = () => {
      const value = read()
      if (value.kind !== kind) throw Error("Inactive case " + kind)
      return value as Extract<T, { kind: typeof kind }>
    }
    return cases[kind](current)
  }}\`
}`,reactiveHTML:`type Drink =
  | { kind: "brewing", minutes: number }
  | { kind: "ready", shelf: string }
  | { kind: "failed", reason: string }

const [drink, set] = signal<Drink>({ kind: "brewing", minutes: 2 })
function Status() {
  const d = drink()
  switch (d.kind) {
    case "brewing":
      return html\`<p>\${d.minutes} min left</p>
        <input aria-label="Note" placeholder="Write a note">
        <button @click=\${() => set({
          ...d, minutes: d.minutes + 1,
        })}>Add a minute</button>\`
    case "ready":
      return html\`<p>Pickup · \${d.shelf}</p>\`
    case "failed":
      return html\`<p role="alert">\${d.reason}</p>\`
  }
}
const brew = () => set({ kind: "brewing", minutes: 2 })
const ready = () => set({ kind: "ready", shelf: "B" })
const fail = () => set({ kind: "failed", reason: "No milk" })
return html\`<div class="drink-state">\${Status}</div>
  <button @click=\${brew}>Brew</button>
  <button @click=\${ready}>Ready</button>
  <button @click=\${fail}>Fail</button>\``,templateReuse:`const [minutes, set] = signal(2)
const [ready, finish] = signal(false)

function Station(mode: "replace" | "reuse") {
  const Ticket = (n: number) => html\`<span>\${n} min</span>
    <input aria-label=\${mode} placeholder="Write a note">\`
  function Fresh(n: number) {
    const input = document.createElement("input")
    input.placeholder = "Write a note"
    input.setAttribute("aria-label", mode)
    return html\`<span>\${n} min</span> \${input}\`
  }
  const view = () => {
    if (ready()) return html\`<p>Ready for pickup</p>\`
    return mode === "reuse" ? Ticket(minutes()) : Fresh(minutes())
  }
  return html\`<div class="identity-test">
    <b>\${mode === "reuse" ? "Reuse template" : "Replace DOM"}</b>
    \${view}
  </div>\`
}

return html\`\${Station("replace")}\${Station("reuse")}
  <button disabled=\${ready}
    @click=\${() => set(minutes() + 1)}>Add a minute</button>
  <button @click=\${() => finish(!ready())}>
    \${() => ready() ? "Brew again" : "Mark ready"}
  </button>\``,tickets:"const [ids, set] = signal([1, 2])\nlet next = 3\nreturn html`<button @click=${() => set([...ids(), next++])}>\n  New ticket\n</button>\n${each(ids, id => id, id => html`\n  <button @click=${() => set(ids().filter(x => x !== id()))}>\n    Serve ${id}\n  </button>`)}`",filterMenu:`const menu = ["Latte", "Iced tea", "Tea", "Mocha"]
const [query, edit] = signal("")
const matches = computed(() => {
  const term = query().trim().toLowerCase()
  return menu.filter(drink => drink.toLowerCase().includes(term))
})
return html\`
  <label>Find a drink <input \${bind(query, edit)}></label>
  <button @click=\${() => edit("")}>Clear</button>
  <p>\${() => matches().length} of \${menu.length} drinks</p>
  <p>\${() => matches().join(" · ") || "No drinks found"}</p>\``,pagedOrders:`const orders = ["Chai", "Latte", "Water", "Tea", "Mocha"]
const [page, go] = signal(1)
const size = 2
const last = Math.ceil(orders.length / size)
const visible = computed(() => {
  const start = (page() - 1) * size
  return orders.slice(start, start + size)
})

return html\`
  <p>\${() => visible().join(" · ")}</p>
  <button disabled=\${() => page() === 1}
    @click=\${() => go(page() - 1)}>Previous</button>
  <button disabled=\${() => page() === last}
    @click=\${() => go(page() + 1)}>Next</button>
  <p>Page \${page} of \${last}</p>\``,sortOrders:`const [ascending, set] = signal(true)
const orders = [{ id: 1, cups: 3 }, { id: 2, cups: 1 }, { id: 3, cups: 2 }]
const sorted = computed(() => {
  const direction = ascending() ? 1 : -1
  return [...orders].sort((a, b) => direction * (a.cups - b.cups))
})

return html\`
  <button @click=\${() => set(!ascending())}>
    \${() => ascending() ? "Largest first" : "Smallest first"}
  </button>
  \${each(sorted, order => order.id, read => html\`
    <label>#\${() => read().id} · \${() => read().cups} cups
      <input placeholder="Order note">
    </label>\`)}\``,reorder:'const [orders, set] = signal(["Ana", "Bo"])\nconst reverse = () => set([...orders()].reverse())\nreturn html`${each(orders, name => name, (name, index) =>\n  html`<label>${() => index() + 1}. ${name}\n    <input placeholder="Drink">\n  </label>`\n)}\n<button @click=${reverse}>Reverse queue</button>`',positionTrap:`const [names, set] = signal(["Ana", "Bo"])
const rows = () => names().map(name =>
  html\`<label>\${name}
    <input placeholder="Drink">
  </label>\`
)
const reverse = () => set([...names()].reverse())
return html\`<div class="order-rows">\${rows}</div>
  <button @click=\${reverse}>Reverse queue</button>\``,compareLists:`// These names are unique and stable. Use IDs for real orders.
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
    return html\`<div class="cup-row">
      <label>\${name}<input placeholder="Note"></label>
      <button @click=\${() => add(cups() + 1)}>
        + Cup · \${cups}
      </button>
    </div>\`
  }

  const rows = keyed
    ? each(queue, name => name, read => Row(read()))
    : () => queue().map(Row)

  return html\`<div class="cup-list">
    <b>\${keyed ? "each" : ".map()"}</b>
    <small>\${starts} setups · \${stops} cleanups</small>
    \${rows}
  </div>\`
}

return html\`
  <button @click=\${reverse}
    disabled=\${() => queue().length < 2}>Reverse</button>
  <button @click=\${serve}
    disabled=\${() => queue().length < 2}>Serve first</button>
  \${List(false)}
  \${List(true)}\``,rowMoves:`const [order, set] = signal(["A", "B", "C", "D", "E", "F"])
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

return html\`
  <b>Backward scan · \${simple} moved</b>
  \${strip}
  <b>each · \${optimal} moved</b>
  <div class="move-strip">
    \${each(order, id => id, id => html\`<span>\${id}</span>\`, report)}
  </div>
  <button @click=\${() => reorder([
    order().at(-1)!, ...order().slice(0, -1)
  ])}>Last to first</button>
  <button @click=\${() => reorder([
    ...order().slice(1), order()[0]
  ])}>First to last</button>
  <button @click=\${() => reorder(order().toReversed())}>Reverse</button>\``,orderTree:`const [items, update] = signal(["Tea", "Mocha", "Latte"])
const reverse = () => update([...items()].reverse())

function Notes(drink: string) {
  const [note, edit] = signal("")
  return html\`<input aria-label=\${drink} placeholder="Add a note"
    \${bind(note, edit)}>\`
}

function Ticket(drink: string) {
  return html\`<label class="study-row">
    <b>\${drink}</b>\${Notes(drink)}
  </label>\`
}

function Queue() {
  return each(items, drink => drink, read => Ticket(read()))
}

return html\`<button @click=\${reverse}>Reverse queue</button>
  \${Queue()}\``,nestedStations:`const [main, move] = signal("Bar")
const [override, change] = signal(true)
const [ids, add] = signal([1])
const inner = () => override() ? "Patio" : main()

function List(station: () => string) {
  return each(ids, id => id, read => html\`
    <p>#\${read} · \${station}
      <input aria-label="Ticket note" placeholder="Note">
    </p>\`)
}

return html\`
  <button @click=\${() => add.update(xs => [...xs, xs.length + 1])}>Add ticket</button>
  <button @click=\${() => move(main() === "Bar" ? "Window" : "Bar")}>Move bar</button>
  <button @click=\${() => change(!override())}>
    \${() => override() ? "Inherit bar" : "Use patio"}
  </button>
  <div class="readouts"><b>Main</b>\${List(main)}</div>
  <div class="readouts"><b>Annex</b>\${List(inner)}</div>\``,sharedValidation:`const [name, setName] = signal("")
const [label, setLabel] = signal("")
const error = computed(() =>
  name().trim().length < 2 ? "Enter at least two characters." : ""
)

return html\`
  <label>Pickup name
    <input required aria-describedby="pickup-error"
      \${bind(name, setName, { validate: error })}>
  </label>
  <small id="pickup-error">\${() => name() && error()}</small>
  <button disabled=\${() => !!error()}
    @click=\${() => setLabel(name().trim())}>Make label</button>
  <output>\${label}</output>
\``,reviewOrder:`const [name, rename] = signal("")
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
return html\`<form class="order-form" @submit=\${submit}>
  <label>Name <input \${bind(name, rename)}></label>
  <label><input type="checkbox" \${bind(delivery, toggle)}> Deliver</label>
  \${() => delivery() ? html\`<label>Address
    <input \${bind(address, move)}>
  </label>\` : null}
  <p role="status">\${() => problem() || (approved() ? summary() : "Ready to review")}</p>
  <div><button disabled=\${() => !!problem()}>\${() => approved() ? "Confirm" : "Review"}</button>
    <button type="button" @click=\${reset}>Reset</button></div>
  <aside>\${receipt}</aside>
</form>\``,listen:`const [name, set] = signal("")
function type(event: Event) {
  if (event.currentTarget instanceof HTMLInputElement)
    set(event.currentTarget.value.toUpperCase())
}
return html\`<label>Name <input @input=\${type}></label>
  <p>Ticket · \${name}</p>\``,greeting:'const [name, edit] = signal("")\nreturn html`<label>Pickup name\n  <input ${bind(name, edit)}>\n</label>\n<p>For ${() => name() || "guest"}</p>\n<button @click=${() => edit("Sam")}>Use Sam</button>`',pickupField:`const [name, edit] = signal("Sam")
const [locked, lock] = signal(false)
const customer = bind(name, edit)
const field = { current: null as HTMLInputElement | null }

return html\`
  <label>Pickup <input \${customer} ref=\${field} disabled=\${locked}></label>
  <label><input type="checkbox" \${bind(locked, lock)}> Lock</label>
  <button disabled=\${locked} @click=\${() => field.current?.select()}>
    Select name
  </button>
  <p>Order for \${name}</p>\``,stock:'const [left, set] = signal(3)\nconst empty = () => left() === 0\nreturn html`<p>In stock · ${left}</p>\n  <button disabled=${empty}\n    @click=${() => set(left()-1)}>\n    ${() => empty() ? "Sold out" : "Sell one"}\n  </button>`',property:'const [hot, set] = signal(true)\nreturn html`<input type="checkbox" .checked=${hot}\n    disabled aria-label="Hot">\n  <button @click=${() => set(!hot())}>Toggle hot</button>`',check:'const [oat, set] = signal(false)\nreturn html`<label>\n  <input type="checkbox" ${bind(oat, set)}>\n  Oat milk\n</label><strong>${() => oat() ? "$5" : "$4"}</strong>`',bulkSelect:`const drinks = ["Tea", "Chai", "Latte"]
const [picked, set] = signal<string[]>([])
const all = () => picked().length === drinks.length
const some = () => picked().length > 0 && !all()

function Option(name: string) {
  const checked = () => picked().includes(name)
  function toggle() {
    set(checked() ? picked().filter(x => x !== name) : [...picked(), name])
  }
  return html\`<label><input type="checkbox"
    .checked=\${checked} @change=\${toggle}> \${name}</label>\`
}

return html\`
  <label><input type="checkbox" .checked=\${all}
    .indeterminate=\${some}
    @change=\${() => set(all() ? [] : drinks)}> Select all</label>
  \${drinks.map(Option)}
  <p>\${() => picked().length} selected</p>\``,number:`const [n, set] = signal(2)
const quantity = bind(n, set, {
  normalize: n => Math.max(1, Math.min(6, Math.round(n))),
})
return html\`<label>Cups
  <input type="number" \${quantity}>
</label><p>Confirmed · \${n}</p>\``,compareBinding:`const [cups, set] = signal(2)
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

return html\`
  <label>bind <input type="number" \${quantity}></label>
  <label>Manual <input type="number"
    .value=\${cups} @change=\${commit} @keydown=\${enter}></label>
  <p>Confirmed · \${cups} \${() => cups() === 1 ? "cup" : "cups"}</p>
  <button @click=\${() => set(2)}>Reset to 2</button>\``,editDraft:`const [name, save] = signal("Ana")
const [draft, edit] = signal(name())
const dirty = () => name() !== draft()
function commit() {
  const next = draft().trim()
  save(next)
  edit(next)
}

return html\`
  <p>Ticket · \${name}</p>
  <label>Pickup name <input \${bind(draft, edit)}></label>
  <button disabled=\${() => !dirty() || !draft().trim()}
    @click=\${commit}>Save</button>
  <button disabled=\${() => !dirty()}
    @click=\${() => edit(name())}>Discard</button>
  <p>\${() => dirty() ? "Unsaved changes" : "Saved"}</p>\``,keyboardSave:`const [saved, save] = signal("—")
function key(e: Event) {
  if (!(e instanceof KeyboardEvent) || e.isComposing) return
  if (!(e.currentTarget instanceof HTMLInputElement)) return
  if (e.key === "Enter") save(e.currentTarget.value)
  if (e.key === "Escape") e.currentTarget.value = ""
}
return html\`
  <label>Drink <input @keydown=\${key} value="Mocha"></label>
  <p>Saved · \${saved}</p>\``,shortcuts:`const [note, save] = signal("No note yet")
const [draft, edit] = signal("")
function key(event: Event) {
  if (!(event instanceof KeyboardEvent) || event.isComposing) return
  if (event.key === "Enter") save(draft())
  if (event.key === "Escape") edit("")
}
return html\`
  <input placeholder="Type a note and press Enter"
    aria-label="Note" \${bind(draft, edit)} @keydown=\${key}>
  <button @click=\${() => save(draft())}>Save</button>
  <p aria-live="polite">Saved · \${note}</p>\``,debounce:`const [draft, edit] = signal("")
const [saved, save] = signal("")
effect(() => {
  const text = draft()
  const id = setTimeout(() => save(text), 600)
  return () => clearTimeout(id)
})
return html\`<label>Note <input \${bind(draft, edit)}></label>
  <p>Saved · \${() => saved() || "—"}</p>\``,checkDepartures:`const [walk, setWalk] = signal<"ridge" | "lake" | null>(null)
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

return html\`
  <label><input type="checkbox" \${bind(offline, setOffline)}> Simulate offline</label>
  <p role="status">\${summary}</p>
  <button @click=\${() => setWalk("ridge")}>Ridge</button>
  <button @click=\${() => setWalk("lake")}>Lake</button>
  <button disabled=\${() => walk() === null} @click=\${retry}>
    \${() => state().status === "failed" ? "Retry" : "Refresh"}
  </button>
  <button disabled=\${() => walk() === null} @click=\${() => setWalk(null)}>Clear</button>\`

async function load(id: string, abort: AbortSignal) {
  if (offline()) throw Error("Offline")
  const response = await fetch("./samples/" + id + ".json", { signal: abort })
  if (!response.ok) throw Error("Unavailable")
  const slots: { seats: number }[] = await response.json()
  return slots.reduce((total, slot) => total + slot.seats, 0)
}

// Guide helper
function latestRequest<K, T>(
  source: () => K | null,
  load: (key: K, abort: AbortSignal) => Promise<T>,
  delayMs = 0,
) {
  type State = { status: "idle" } | { status: "loading" }
    | { status: "ready", data: T } | { status: "failed", error: unknown }
  const key = computed(source)
  const [state, setState] = signal<State>({ status: "idle" })
  const [attempt, setAttempt] = signal(0)

  effect(() => {
    const current = key()
    if (current === null) return setState({ status: "idle" })
    attempt()
    const controller = new AbortController()
    const abort = controller.signal
    setState({ status: "loading" })
    // Run outside tracking so only the key and retry trigger a request.
    const timer = setTimeout(async () => {
      let result: State
      try { result = { status: "ready", data: await load(current, abort) } }
      catch (error) { result = { status: "failed", error } }
      // A loader can ignore abort and still resolve or reject.
      if (!abort.aborted) setState(result)
    }, delayMs)
    return () => { clearTimeout(timer); controller.abort() }
  })

  return { state, retry: () => setAttempt.update(n => n + 1) }
}`,fetchCustomer:`type Result = {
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
return html\`<div class="bench">
  <div class="actions">
    <button disabled=\${waiting} @click=\${() => start(++sequence)}>Next customer</button>
    <button disabled=\${waiting} @click=\${() => run(false)}>Queue 10</button>
    <button disabled=\${waiting} @click=\${() => run(true)}>Burst 10</button>
    <button disabled=\${idle} @click=\${stop}>Stop</button>
  </div>
  <div class="activity" aria-live="polite">
    <b>\${() => loading() || (waiting() ? "Between requests" : "Idle")}</b>
    <span>\${pending} queued</span>
  </div>
  <div class="totals">
    <span>Avg fetch<b>\${average}</b></span>
    <span>JSON bytes<b>\${() => totals().bytes.toLocaleString()}</b></span>
    <span>Received<b>\${() => totals().ok}</b></span>
    <span>Cancelled<b>\${() => totals().cancelled}</b></span>
    <span>Errors<b>\${() => totals().error}</b></span>
    <span>Requests<b>\${() => totals().ok + totals().cancelled + totals().error + Number(!!loading())}</b></span>
  </div>
  <div class="requests">
    <div class="line"><span>ID</span><span>Latest first</span><span>Time</span><span>Bytes</span></div>
    \${each(history, row => row.seq, read => {
      const row = read()
      return html\`<div class=\${"line " + row.status}>
        <span>\${row.id}</span><span>\${row.name}</span>
        <span>\${duration(row.ms)}</span><span>\${row.bytes || "—"}</span>
      </div>\`
    })}
  </div>
</div>\``,requestLifecycle:`type Drink = "Latte" | "Tea"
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

return html\`
  <p role="status">\${status}</p>
  <button @click=\${() => send({ drink: "Latte" })}>Slow latte</button>
  <button @click=\${() => send({ drink: "Tea" })}>Fast tea</button>
  <button @click=\${() => send({ drink: "Tea", fail: true })}>Fail</button>
  <button @click=\${() => send(null)}>Cancel</button>\`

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
}`,lateReply:`const [request, send] = signal<Promise<string> | null>(null)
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

return html\`
  <button disabled=\${waiting} @click=\${start}>Latte, then tea</button>
  <button disabled=\${() => !waiting} @click=\${() => finish()}>
    Deliver late latte
  </button>
  <div class="readouts">
    <p>Unguarded <b>\${plain}</b></p>
    <p>With cleanup <b>\${guarded}</b></p>
  </div>\``,pendingTicket:`const [station, setStation] = signal("Bar")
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

return html\`
  <p>Current station · \${station}</p>
  <button @click=\${issue}>Issue ticket</button>
  <button @click=\${() => setStation(
    station() === "Bar" ? "Patio" : "Bar"
  )}>Switch station</button>
  <div class="readouts">
    <p>Guarded effect <b>\${guarded}</b></p>
    <p>Snapshot + effect <b>\${captured}</b></p>
    <p>onUpdate <b>\${watched}</b></p>
  </div>\``,temporaryNotice:`const [notice, show] = signal<{ text: string } | null>(null)
effect(() => {
  if (!notice()) return
  const timer = setTimeout(() => show(null), 2500)
  return () => clearTimeout(timer)
})

return html\`
  <button @click=\${() => show({ text: "Order saved" })}>Save order</button>
  <button @click=\${() => show({ text: "Order sent" })}>Send order</button>
  <p role="status">\${() => notice()?.text}</p>\``,returnedTimer:`const [open, set] = signal(false)
const [seconds, tick] = signal(0)
const Timer = returning(() => {
  const id = setInterval(() => tick.update(n => n + 1), 1000)
  return {
    view: html\`<p>Brewing…</p>\`,
    cleanup: () => clearInterval(id),
  }
})
return html\`<strong>\${seconds}s</strong>
  <button @click=\${() => set(!open())}>
    \${() => open() ? "Pause" : "Start"}
  </button>
  \${() => open() ? Timer() : null}\`

// Guide helper
function returning(setup: () => { view: View, cleanup: () => void }) {
  return () => {
    const { view, cleanup } = setup()
    onCleanup(cleanup)
    return view
  }
}`,focus:`const field = { current: null as HTMLInputElement | null }
const [open, set] = signal(true)
const [status, show] = signal("")

function toggle() {
  set(!open())
  show(field.current ? "Attached to a new input" : "Cleared to null")
}

return html\`
  \${() => open() ? html\`
    <input ref=\${field} aria-label="Order" value="Mocha">
  \` : null}
  <button @click=\${() => field.current?.select()}
    disabled=\${() => !open()}>Select order</button>
  <button @click=\${toggle}>
    \${() => open() ? "Remove" : "Restore"}
  </button>
  <p>\${status}</p>\``,measure:`const [open, set] = signal(false)
function Ticket() {
  const [size, show] = signal(0)
  const card = document.createElement("div")
  card.textContent = "Pickup ticket"
  onMount(() => show(card.offsetWidth))
  return html\`\${card}<p>Mounted at \${size}px wide</p>\`
}
return html\`<button @click=\${() => set(!open())}>
  \${() => open() ? "Close" : "Mount ticket"}
</button>\${() => open() ? Ticket() : null}\``,elementCallback:`function afterInsert<T extends Element>(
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
  return html\`<input ref=\${start} aria-label="Draft" placeholder="Note">\`
}
return html\`<p>Editing time · \${seconds}s</p>
  <button @click=\${() => set(!open())}>
    \${() => open() ? "Close" : "Edit"}
  </button>
  \${() => open() ? Editor() : null}\``,mountTiming:`const [open, set] = signal(false)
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

return html\`
  <button @click=\${() => run(false)}>Mount</button>
  <button @click=\${() => run(true)}>Mount then remove</button>
  <div class="readouts">
    <p>effect <b>\${early}</b></p>
    <p>queueMicrotask <b>\${queued}</b></p>
    <p>Guarded task <b>\${guarded}</b></p>
    <p>onMount <b>\${mounted}</b></p>
  </div>
  \${() => open() ? Ticket() : null}\``,cleanupLifetime:`const [open, set] = signal(false)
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

return html\`
  <button @click=\${() => set(!open())}>
    \${() => open() ? "Close" : "Open"}
  </button>
  <button disabled=\${() => !open()}
    @click=\${() => rename(name() === "Ana" ? "Sam" : "Ana")}>
    Rename
  </button>
  <p>Ticket · \${() => open() ? Ticket() : "Closed"}</p>
  <div class="readouts">
    <p>View cleanups <b>\${direct}</b></p>
    <p>Effect cleanups <b>\${tracked}</b></p>
  </div>\``,failedSetup:`const [early, countEarly] = signal(0)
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
return html\`<button @click=\${test}>Fail setup and send order</button>
  <p>Orders received after failure</p>
  <p>onCleanup · \${early}</p>
  <p>Returned cleanup · \${late}</p>\`

// Guide helper
function returning(setup: () => { view: View, cleanup: () => void }) {
  return () => {
    const { view, cleanup } = setup()
    onCleanup(cleanup)
    return view
  }
}`,snapshot:`const [bar, set] = signal("Bar")
const [ticket, next] = signal(1)
const stampFor = (id: number) => "Ticket " + id + " · " + bar()
const [stamp, print] = signal(stampFor(ticket()))
onUpdate(ticket, id => print(stampFor(id)))
return html\`<p>\${stamp}</p>
  <button @click=\${() => set(bar() === "Bar" ? "Patio" : "Bar")}>
    Station · \${bar}
  </button>
  <button @click=\${() => next.update(n => n+1)}>Next ticket</button>\``,stampComparison:`const [ticket, issue] = signal(1)
const [bar, switchBar] = signal("Bar")
const [live, display] = signal("")
const [stamp, print] = signal("No new ticket")
const label = (id: number) => "#" + id + " · " + bar()

effect(() => display(label(ticket())))
onUpdate(ticket, id => print(label(id)))

return html\`
  <button @click=\${() => issue.update(n => n + 1)}>Issue ticket</button>
  <button @click=\${() => switchBar(
    bar() === "Bar" ? "Patio" : "Bar"
  )}>Switch station</button>
  <div class="readouts">
    <p>effect <b>\${live}</b></p>
    <p>onUpdate <b>\${stamp}</b></p>
  </div>\``,liveBadge:`const [ready, set] = signal(false)
const badge = css\`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 20px;
  background: \${() => ready() ? "#d7efdf" : "#ede7fa"};
  &::before {
    content: "";
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: \${() => ready() ? "#087057" : "#7342a3"};
  }
\`
return html\`
  <strong \${badge}>\${() => ready() ? "Ready" : "Brewing"}</strong>
  <button @click=\${() => set(!ready())}>Toggle</button>\``,compareClasses:`const [paid, pay] = signal(false)
const [rush, flag] = signal(false)
const [iced, chill] = signal(false)

const helper = classes("drink-tag", { paid, rush, iced })
const plain = () => [
  "drink-tag", paid() && "paid",
  rush() && "rush", iced() && "iced",
].filter(Boolean).join(" ")

return html\`
  <button aria-pressed=\${paid} @click=\${() => pay(!paid())}>Paid</button>
  <button aria-pressed=\${rush} @click=\${() => flag(!rush())}>Rush</button>
  <button aria-pressed=\${iced} @click=\${() => chill(!iced())}>Iced</button>
  <p class=\${helper}>classes · \${helper}</p>
  <p class=\${plain}>Array · \${plain}</p>\``,fill:`const [level, set] = signal(25)
const bar = inline({ height: "12px", borderRadius: "6px" })
const cup = inline({ ...bar, background: "teal", width: () => level() + "%" })
const pitcher = inline({ ...bar, background: "slateblue", width: () => (100 - level()) + "%" })

return html\`<div class="pour-example">
  <p>In cup · \${cup.width}</p>
  <div class="pour-track"><div \${cup}></div></div>
  <p>In pitcher · \${pitcher.width}</p>
  <div class="pour-track"><div \${pitcher}></div></div>
  <button @click=\${() => set(level() + 25)} disabled=\${() => level() === 100}>Pour</button>
  <button @click=\${() => set(0)}>Reset</button>
</div>\``,compareStyles:`const [level, set] = signal(25)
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

return html\`
  <button @click=\${decorate}>Add outlines</button>
  <button @click=\${() => set(level() % 100 + 25)}>Pour</button>
  <p>inline · \${width}</p>
  <div class="pour-track">
    <div ref=\${a} \${barStyle}></div>
  </div>
  <p>Style string · \${width}</p>
  <div class="pour-track">
    <div ref=\${b} style=\${styleText}></div>
  </div>\``,reactiveCss:`const [orders, set] = signal([1, 2])

function Ticket(id: number) {
  const [amount, change] = signal(id === 1 ? 0.25 : 0.75)
  const [urgent, toggle] = signal(false)
  const ink = () => urgent() ? "#b54724" : "teal"
  const direct = inline({
    backgroundColor: ink,
    transform: () => "scaleX(" + amount() + ")",
  })
  const tagged = css\`
    & > i {
      color: \${ink};
      background-color: currentColor;
      transform: scaleX(\${amount});
    }
    &:hover > i { outline: 2px solid currentColor; }
  \`

  return html\`<div>
    <button @click=\${() => change(amount() % 1 + 0.25)}>
      Advance #\${id} · \${() => amount() * 100}%
    </button>
    <button aria-pressed=\${urgent} @click=\${() => toggle(!urgent())}>
      \${() => urgent() ? "Normal" : "Urgent"}
    </button>
    <p>inline()</p><div class="recipe-track"><i \${direct}></i></div>
    <p>css tag</p><div class="recipe-track" \${tagged}><i></i></div>
  </div>\`
}

return html\`<div>
  <style>
    .recipe-track { background:#edf2ee; margin-bottom:12px }
    .recipe-track > i { display:block; height:12px; transform-origin:left }
  </style>
  <button @click=\${() => set(orders().length ? orders().slice(1) : [1, 2])}>
    \${() => orders().length ? "Remove first" : "Restore orders"}
  </button>
  \${each(orders, id => id, read => Ticket(read()))}
</div>\``,progressStyles:`const [fraction, set] = signal(0.25)
const transform = () => "scaleX(" + fraction() + ")"
const direct = inline({ transform })
const variable = inline({ "--progress": fraction })
const Track = (label: string, bar: View) => html\`
  <p>\${label}</p><div class="pour-track">\${bar}</div>\`
function outline(e: Event) {
  if (!(e.currentTarget instanceof HTMLElement)) return
  const bars = e.currentTarget.parentElement!.querySelectorAll("i")
  for (const bar of bars) bar.style.outline = "2px solid coral"
}

return html\`<div>
  <style>
    .pour-track i {
      display:block; height:12px; background:teal;
      transform-origin:left; transform:scaleX(var(--progress, 1));
    }
  </style>
  <button @click=\${outline}>Add outlines</button>
  <button @click=\${() => set(fraction() % 1 + 0.25)}>Advance</button>
  \${Track("inline()", html\`<i \${direct}></i>\`)}
  \${Track("String", html\`<i style=\${() => "transform:" + transform()}></i>\`)}
  \${Track("CSS variable", html\`<i style=\${() => "--progress:" + fraction()}></i>\`)}
  \${Track("CSS variable via inline()", html\`<i \${variable}></i>\`)}
  \${Track("String tag · baseline", html\`<i style=\${inlineCss\`transform: scaleX(\${fraction})\`}></i>\`)}
</div>\`

// Guide helper
function inlineCss(parts: TemplateStringsArray, ...values: (() => number)[]) {
  return () => values.reduce((text, read, i) => {
    const value = read()
    if (!Number.isFinite(value)) throw Error("Expected a finite CSS number")
    return text + value + parts[i + 1]
  }, parts[0])
}`,cssTheme:`const [night, toggle] = signal(false)
const [special, mark] = signal(false)
const ink = () => night() ? "#6743a1" : "#126348"
const override = () => special() ? "#a24021" : null

const theme = inline({ "--ticket-ink": ink })
const annex = inline({ "--ticket-ink": override })
return html\`<div \${theme}>
  <style>
    .pickup-label {
      display: inline-block; background: var(--ticket-ink);
      color: white; border-radius: 8px; padding: 6px 12px;
    }
  </style>
  <p><span class="pickup-label">Main</span>
    <span class="pickup-label" \${annex}>Annex</span>
  </p>
  <button @click=\${() => toggle(!night())}>Switch theme</button>
  <button @click=\${() => mark(!special())}>
    \${() => special() ? "Inherit theme" : "Override annex"}
  </button>
</div>\``,responsiveTicket:`const [narrow, toggle] = signal(false)
const maxWidth = () => narrow() ? "154px" : null
const frame = inline({ maxWidth })
return html\`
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
  <div class="receipt-frame" \${frame}>
    <div class="receipt-item"><b>Honey latte</b><span>$5.00</span></div>
  </div>
  <button @click=\${() => toggle(!narrow())}>
    \${() => narrow() ? "Widen ticket" : "Narrow ticket"}
  </button>\``,scopedRules:`const [ids, set] = signal([1, 2])

function Order(id: number) {
  const [progress, change] = signal(id === 1 ? 25 : 75)
  const local = css\`
    display: block;
    background: #edf2ee;
    border-radius: 6px;
    & > i {
      display: block;
      width: \${() => progress() + "%"};
      height: 10px;
      background: teal;
      border-radius: inherit;
    }
  \`
  const fill = inline({ "--done": () => progress() + "%" })
  return html\`<div>
    <button @click=\${() => change(progress() % 100 + 25)}>
      Advance #\${id} · \${progress}%
    </button>
    <p>Stylesheet</p>
    <span class="recipe-meter" \${fill}><i></i></span>
    <p>Native @scope</p>
    <span class="meter" \${fill}><i></i></span>
    <p>Reactive CSS tag</p>
    <span \${local}><i></i></span>
  </div>\`
}

return html\`<div>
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
  <button @click=\${() => set(ids().length ? ids().slice(1) : [1, 2])}>
    \${() => ids().length ? "Remove first" : "Restore orders"}
  </button>
  \${each(ids, id => id, read => Order(read()))}
</div>\``,dualCss:`const [ready, set] = signal(false)
const [pinned, pin] = signal(true)

const rules = css\`
  padding: 12px;
  border-radius: 10px;
  color: white;
  background-color: \${() => ready() ? "#087057" : "#7342a3"};
\`
const override = inline({
  backgroundColor: () => pinned() ? "#964017" : null,
})

return html\`
  <div \${rules}>Rule alone</div>
  <div \${rules} \${override}>Rule + inline</div>
  <div \${override} \${rules}>Inline + rule</div>
  <button @click=\${() => set(!ready())}>
    \${() => ready() ? "Rule → purple" : "Rule → green"}
  </button>
  <button @click=\${() => pin(!pinned())}>
    \${() => pinned() ? "Remove inline" : "Restore inline"}
  </button>\``,bareTicket:`const shape = inline({ borderRadius: "24px" })

function Ticket(name: string) {
  const [ready, set] = signal(false)
  const [open, show] = signal(false)
  const ink = () => ready() ? "#087057" : "#7342a3"
  const action = css\`
    &:enabled { background: \${ink}; }
    &:hover { text-decoration: underline; }
  \`

  return html\`
    <article class="attachment">
      <strong>\${name}</strong>
      <button \${shape} \${action} @click=\${() => set(!ready())}>
        \${() => ready() ? "Ready" : "Brewing"}
      </button>
      <label><input type="checkbox" .checked=\${open} @change=\${() => show(!open())}> Extras</label>
      \${() => open() ? html\`<footer><button @click=\${() => show(false)}>Hide extras</button></footer>\` : null}
    </article>\`
}
return html\`\${Ticket("Latte")}\${Ticket("Mocha")}\``,sheetTicket:`const [narrow, limit] = signal(false)

function Ticket(name: string) {
  const [ready, set] = signal(false)
  const [open, show] = signal(false)
  const ink = () => ready() ? "#087057" : "#7342a3"
  return () => {
    const sheet = narrow() ? css\`
      & > button {
        border-radius: 24px;
        background: \${ink};
        &:hover { text-decoration: underline; }
      }
    \` : css\`
      & button {
        border-radius: 24px;
        background: \${ink};
        &:hover { text-decoration: underline; }
      }
    \`

    return html\`
      <article class="attachment" \${sheet}>
        <strong>\${name}</strong>
        <button @click=\${() => set(!ready())}>
          \${() => ready() ? "Ready" : "Brewing"}
        </button>
        <label><input type="checkbox" .checked=\${open} @change=\${() => show(!open())}> Extras</label>
        \${() => open() ? html\`<footer><button @click=\${() => show(false)}>Hide extras</button></footer>\` : null}
      </article>\`
  }
}
return html\`
  <label><input type="checkbox" @change=\${() => limit(!narrow())}> Direct children only</label>
  \${Ticket("Latte")}\${Ticket("Mocha")}\``,geometry:'const [radius, set] = signal(8)\nconst ring = svg`<circle cx="32" cy="32" r=${radius} fill="teal" />`\nconst picture = svg`<svg viewBox="0 0 64 64" width="96" height="96"\n  role="img" aria-label="Growing circle">${ring}</svg>`\nreturn html`<div>${picture}</div>\n  <button @click=${() => set.update(r => r === 24 ? 8 : r+4)}>\n    Radius · ${radius}\n  </button>`',spark:'const [high, set] = signal(false)\nconst points = () => high() ? "0,36 40,6 80,20" : "0,36 40,30 80,20"\nconst graph = svg`<svg viewBox="0 0 80 40" width="160">\n  <polyline points=${points} fill="none" stroke="teal" stroke-width="3" />\n</svg>`\nreturn html`${graph}\n<button @click=${() => set(!high())}>Toggle rush</button>`',svgFragments:`const [high, set] = signal(false)
const line = () => high() ? "M0 30 L35 4 L70 22" : "M0 30 L35 24 L70 22"
const fragment = svg\`<path d=\${line} />\`

// A separate HTML literal parses this path outside an SVG.
const misplaced = html\`<path d="M0 30 L35 24 L70 22"></path>\`
function Chart(content: View) {
  return html\`<svg viewBox="0 0 70 34" width="104"
    fill="none" stroke="teal" stroke-width="3">\${content}</svg>\`
}
return html\`
  <button @click=\${() => set(!high())}>Toggle peak</button>
  <div class="readouts">
    <p>One HTML literal
      <svg viewBox="0 0 70 34" width="104"
        fill="none" stroke="teal" stroke-width="3">
        <path d="M0 30 L35 24 L70 22"></path>
      </svg>
    </p>
    <p>HTML fragment · blank \${Chart(misplaced)}</p>
    <p>SVG fragment \${Chart(fragment)}</p>
  </div>\``,svgTemplates:`const [radius, set] = signal(10)
const ring = svg\`<svg viewBox="0 0 80 60" width="104">
  <circle cx="40" cy="30" r=\${radius} fill="teal" />
</svg>\`
return html\`
  <button @click=\${() => set(radius() === 25 ? 10 : radius() + 5)}>
    Grow · \${radius}
  </button>
  <div class="readouts">
    <p>svg tag \${ring}</p>
    <p>html + CSS
      <svg viewBox="0 0 80 60" width="104">
        <circle cx="40" cy="30" fill="teal"
          style=\${() => "r:" + radius() + "px"} />
      </svg>
    </p>
  </div>\``,compareQueryParam:`// Independent parameters let you test each version with Back.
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
return html\`
  <button @click=\${() => pickup.go(next(pickup.current()))}>Toggle queryParam</button>
  <button @click=\${() => go(next(manual()))}>Toggle manual</button>
  <div class="readouts">
    <p>queryParam · pickup <b>\${pickup.current}</b></p>
    <p>History · manual <b>\${manual}</b></p>
  </div>\``,recovery:`const [cups, add] = signal(1)
function Printer() {
  const [jammed, jam] = signal(false)
  function receipt() {
    if (jammed()) throw Error("Paper jam")
    return "Receipt · $" + cups() * 4
  }
  return html\`<p>\${receipt}</p>
    <button @click=\${() => jam(true)}>Jam printer</button>\`
}
return html\`
  <p>\${cups} × $4 latte</p>
  <button @click=\${() => add(cups()+1)}>Add a latte</button>
  <div class="printer">
    \${boundary(Printer, (error, retry) => html\`
      <p role="alert">\${String(error)}</p>
      <button @click=\${retry}>Retry printer</button>\`)}
  </div>\``,compareBoundary:`const [online, set] = signal(true)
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
  return html\`<input aria-label="Boundary draft" placeholder="Note">
    <p>\${print}</p>\`
}

return html\`
  <button @click=\${() => set(!online())}>
    \${() => online() ? "Disconnect" : "Reconnect"}
  </button>
  <div class="order-rows">
    <b>Local catch</b>
    <input aria-label="Local draft" placeholder="Note">
    <p>\${status}</p>
  </div>
  <div class="order-rows">
    <b>Boundary</b>
    \${boundary(Printer, (error, retry) => html\`
      <p>\${String(error)}</p>
      <button @click=\${retry}>Retry</button>\`)}
  </div>\``},z=document.querySelector("nav"),K=document.querySelector("select"),be=new Map;function g(e,t="",n=""){let o=document.createElement(e);return o.className=t,o.textContent=n,o}function $t(e,t,n){let o=g("div","panel"),r=g("div","codeBox"),s=g("div","tools"),i=g("button","","Full code");s.append(g("b","","TypeScript"),i);let a=e==="jsxCard"?`import { html, render, signal } from "../src";
function Card(props) {
  const [gift, toggle] = signal(false);
  return html\`<article class="order-study">
    <header><b>\${props.title}</b>
      <button @click=\${() => toggle(!gift())} aria-pressed=\${gift}>
        \${() => gift() ? "Gift ✓" : "Gift"}
      </button>
    </header>
    \${props.children}
    \${props.footer}
  </article>\`;
}
function Quantity({ count, add }) {
  return html\`<div><span>Cups · \${count}</span>
    <button @click=\${add}>Add cup</button>
  </div>\`;
}
function Total({ count }) {
  return html\`<footer>Total <b>\${() => "$" + count() * 4}</b></footer>\`;
}
function compose(part, props, child) {
  return part(child === undefined ? props : { ...props, children: child });
}
const root = document.querySelector("main");
render(root, () => {
  const [count, set] = signal(1);
  const add = () => set(count() + 1);
  const order = compose(Card, {
    title: "Honey latte",
    footer: compose(Total, {
      count
    })
  }, compose(Quantity, {
    count,
    add
  }));
  return html\`
    <div class="pickup-board">
      <small>Pickup · 42</small>
      \${order}
    </div>\`;
});
`:void 0,c=g("button","","Show JS");if(a)s.append(c);let d=g("pre"),p=g("code");d.append(p),r.append(s,d);let f=g("div","preview"),h=g("div","tools"),m=g("button","","↻ Reset");m.setAttribute("aria-label","Reset "+n),h.append(g("b","","Live example"),m);let b=g("div","stage"),y=g("p","hint");f.append(h,b,y),o.append(r,f);let v=!1,x=!1,A;function O(){let I=me[e],T=e==="fetchCustomer";o.classList.toggle("monitor",T||me[e].includes("// Study helpers")||["reactiveHTML","templateReuse","positionTrap","compareLists","rowMoves","compareClasses","compareStyles","progressStyles","dualCss","bareTicket","sheetTicket","reactiveCss","cssTheme","responsiveTicket","scopedRules","svgFragments","svgTemplates","keyboardSave","compareBinding","shareState","counters","bulkSelect","editDraft","pagedOrders","sortOrders","compareBoundary","notificationShelf","lateReply","requestLifecycle","compareQueryParam","stockSignals","cartSignals","compareBatch","nestedStations","editHistory","filterMenu","pendingTicket","cleanupLifetime","mountTiming","stampComparison","focus","elementCallback"].includes(e)),s.querySelector("b").textContent=x?"Generated JS":a?"TSX":T&&!v?"TypeScript · effect":"TypeScript";let C=T?I.slice(I.indexOf("const [request"),I.indexOf("// Only a settled")).trimEnd():I.split(/\n\n\/\/ (?:Guide helper|Study helpers)\n/)[0];if(p.replaceChildren(),d.scrollTop=0,(x&&a?a:v?ft(I):C).split(`
`).forEach((ae,ee)=>p.append(ee?`
`:"",ce(ae))),x)d.scrollTop=d.scrollHeight;c.textContent=x?"Show TSX":"Show JS",i.hidden=x,i.textContent=v?"Example only":"Full code",i.setAttribute("aria-pressed",String(v))}if(y.textContent=t,e==="positionTrap"){let I=g("a","","Try keyed rows");I.href="#compare-lists",y.append(" ",I)}return i.onclick=()=>{v=!v,O()},c.onclick=()=>{x=!x,O()},m.onclick=()=>{A?.(),A=H(b,pe[e])},O(),{panel:o,mount(){A=H(b,pe[e])},dispose(){A?.()}}}var wt=document.querySelector("#reference");for(let[e,t]of kt){let n=g("optgroup");n.label=e,z.append(g("h4","",e));for(let o of t){let[r,s,i]=vt[o],a=g("section");a.id=o;let c=g("div","meta"),d=g("h2"),p=g("a","",o);p.href="#"+o,d.append(p);let f=g("a","implementation","Source");f.href="#source-"+o,f.setAttribute("aria-label","Source for "+o),c.append(g("span","num",String(be.size+1).padStart(2,"0")),d,g("span","category",e),f);let h=$t(r,i,o);a.append(c,g("p","why",s),h.panel),wt.append(a),h.mount();let m=p.cloneNode(!0);z.append(m),n.append(new Option(o,o)),be.set(a,m)}K.append(n)}var Ie=document.querySelector("#cookbook"),oe=document.querySelector("#recipe"),ie=g("a","overview","Cookbook");ie.href="#cookbook";z.append(ie);K.append(new Option("Cookbook","cookbook"));be.set(Ie,ie);var he=document.querySelector(".recipes"),Tt=document.querySelector("#cookbook input"),Ho=document.querySelector(".matches"),Io=Ne.map(([e,t])=>{let n=g("div","recipe-group");n.append(g("h3","",e));let o=t.map(([r,s,i])=>{let a=g("a","",i);a.href="#"+r,n.append(a);let c=Le(me[s]).filter((p)=>p!=="render"||/\brender\(/.test(me[s])),d=[e,i,r,...c].join(" ").toLowerCase();return{link:a,keywords:d}});return he.append(n),{group:n,cards:o}});function xt(){let e=Tt.value.toLowerCase().trim().split(/\s+/),t=0;for(let{group:n,cards:o}of Io){let r=t;for(let{link:s,keywords:i}of o)if(s.hidden=!e.every((a)=>i.includes(a)),!s.hidden)t++;n.hidden=t===r}Ho.textContent=t?t+(t===1?" recipe":" recipes"):"No matches. Try list, request or effect."}Tt.oninput=xt;xt();K.onchange=()=>{location.hash=K.value,document.getElementById(K.value)?.scrollIntoView()};var re;function De(){if(wt.firstElementChild.getBoundingClientRect().top>115){re?.removeAttribute("aria-current"),re=void 0,K.value="";return}let e=ie;for(let[t,n]of be){if(t.getBoundingClientRect().top>115)break;e=n}if(window.innerHeight+scrollY>=document.body.scrollHeight-2)e=ie;if(e===re)return;if(re?.removeAttribute("aria-current"),re=e,e.setAttribute("aria-current","location"),K.value=e.hash.slice(1),e.offsetTop<z.scrollTop||e.offsetTop+e.offsetHeight>z.scrollTop+z.clientHeight)z.scrollTop=e.offsetTop-z.clientHeight/2}var fe,se;function St(){fe?.dispose(),oe.replaceChildren();let e=Z.get(location.hash),{slug:t,category:n,demo:o,title:r,hint:s}=e??He[0];se?.removeAttribute("aria-current"),se=he.querySelector(`a[href="#${t}"]`),se.setAttribute("aria-current","true");let i=g("h3","",r);i.id="recipe-title";let a=g("a","recipe-link",r);if(a.href="#"+t,i.replaceChildren(a),fe=$t(o,s,r),oe.dataset.demo=o,oe.append(g("div","kicker",n),i),o==="jsxCard"){let d=g("div","integration"),p=g("a","","See ordinary HTML calls");p.href="#composition",d.append(g("b","","Guide only · outside the public API"),g("p","","Bun turns JSX into calls to compose, a small helper in docs/compose.ts. It calls Card with its props and child. The resulting view goes into an ordinary HTML slot."),p),oe.append(d)}if(oe.append(fe.panel),fe.mount(),e||location.hash==="#cookbook"){let c=se.getBoundingClientRect(),d=he.getBoundingClientRect();if(!se.hidden&&(c.top<d.top||c.bottom>d.bottom))he.scrollTop+=c.top-d.top-d.height/2;let p=Ie.getBoundingClientRect().top;if(p>115||p<0)Ie.scrollIntoView()}De()}window.addEventListener("hashchange",St);Ue();window.addEventListener("scroll",De,{passive:!0});window.addEventListener("resize",De);document.getElementById(location.hash.slice(1))?.scrollIntoView();St();
