// Computations subscribe only to the sources they read on their last run.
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
