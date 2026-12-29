import { profiledMount } from "../src/testing"
import { expect, test } from "bun:test"
import { batch } from "../src"
import { computed, effect, onCleanup, signal } from "../src"
import { dependencies, mount } from "../src/framework"

test("reruns dispose nested work and both cleanup styles exactly once", () => {
  const [id, change] = signal(1)
  const [pulse, send] = signal("a")
  const before = dependencies().length
  const log: string[] = []
  const stop = profiledMount(() => {
    effect(() => {
      const key = id()
      effect(() => { log.push(key + pulse()) })
      onCleanup(() => { log.push("off" + key) })
      return () => { log.push("stop" + key) }
    })
  })
  batch(() => { change(2); send("b") })
  send("c")
  stop()
  stop()
  send("d")
  expect(log).toEqual(["1a","off1","stop1","2b","2c","off2","stop2"])
  expect(dependencies()).toHaveLength(before)
})

test("updaters isolate reads, restore tracking after errors and accept function values", () => {
  const [label, rename] = signal("bar")
  const [n, set] = signal(1)
  const [fn, replace] = signal<() => number>(() => 1)
  replace(() => 4)
  replace.update(old => () => old()+1)
  expect(fn()()).toBe(5)
  const log: string[] = []
  const stop = effect(() => {
    try { set.update(() => { label(); throw Error("failed update") }) } catch {}
    const value = n()
    set.update(previous => {
      log.push(label() + value)
      return previous
    })
  })
  rename("patio")
  set.update(x => x + 1)
  stop()
  expect(log).toEqual(["bar1","patio2"])
})

test("equality is lazy across diamonds, early reads, dynamic dependencies and batches", () => {
  const [n, set] = signal(0)
  const [enabled, toggle] = signal(true)
  let checks = 0, runs = 0
  const full = computed(() => { checks++; return n() >= 3 })
  const text = computed(() => { runs++; return full() ? "full" : "open" })
  const log: string[] = []
  const stop = mount(() => {
    effect(() => { log.push(enabled() ? text()+full() : "off") })
  })
  set(1)
  batch(() => { set(2); expect(full()).toBe(false); set(3) })
  set(4)
  toggle(false)
  set(1)
  set(0)
  expect(checks).toBe(5)
  toggle(true)
  expect(runs).toBe(3)
  expect(log).toEqual(["openfalse","fulltrue","off","openfalse"])
  stop()
})

test("effect cleanup runs untracked and never leaves sibling tasks behind if one fails", () => {
  const [v, set] = signal(0)
  let disposed = false
  const stop = mount(() => {
    onCleanup(() => { throw Error("failed") })
    onCleanup(() => { disposed = true })
  })
  expect(stop).toThrow()
  expect(disposed).toBe(true)
  const [trigger, change] = signal(0)
  let runs = 0
  const off = effect(() => {
    trigger()
    runs++
    onCleanup(() => { v() })
  })
  change(1) // Cleanup reads v while the effect is still live.
  set(1)
  expect(runs).toBe(2)
  off()
})

test("repeated reads track one input at its most recently observed version", () => {
  const [count, set] = signal(0, "Count")
  const seen: number[] = []
  const stop = profiledMount(() => {
    effect(() => {
      if (count() === 0) set(1)
      seen.push(count())
    }, "Normalize")
  })
  expect(dependencies().find(d => d.target === "Normalize")?.inputs).toEqual(["Count"])
  set(2)
  stop()
  set(3)
  expect(seen).toEqual([1, 2])
})

test("a failed computed refresh does not strand stale siblings", () => {
  const [n, set] = signal(0)
  const failure = Error("price unavailable")
  const prices: number[] = [], totals: number[] = []
  const stop = mount(() => {
    const price = computed(() => {
      if (n() === 1) throw failure
      return n()
    })
    const total = computed(() => n() * 10)
    effect(() => { prices.push(price()) })
    effect(() => { totals.push(total()) })
  })
  expect(() => set(1)).toThrow(failure)
  set(2)
  set(3)
  stop()
  expect(prices).toEqual([0, 2, 3])
  expect(totals).toEqual([0, 10, 20, 30])
})

test("a flush reports all unhandled failures and releases the queue", () => {
  const [n, set] = signal(0)
  const seen: number[] = []
  const stop = mount(() => {
    for (const name of ["one", "two"]) effect(() => {
      if (n() === 1) throw Error(name)
    })
    effect(() => { seen.push(n()) })
  })
  let error: unknown
  try { set(1) } catch (cause) { error = cause }
  expect(error).toBeInstanceOf(AggregateError)
  expect((error as AggregateError).errors.map(e => e.message)).toEqual(["one", "two"])
  set(2)
  stop()
  expect(seen).toEqual([0, 1, 2])
})

test("a failed computed read can retry and recover", () => {
  const [bad, set] = signal(false)
  const price = computed(() => {
    if (bad()) throw Error("bad price")
    return 3
  })
  expect(price()).toBe(3)
  set(true)
  expect(price).toThrow("bad price")
  expect(price).toThrow("bad price")
  set(false)
  expect(price()).toBe(3)
})

test("a write based on previous state does not subscribe the enclosing effect", () => {
  const [step, change] = signal(1)
  const [sum, set] = signal(0)
  const stop = effect(() => {
    const n = step()
    set.update(previous => previous + n)
  })
  set(5)
  change(2)
  expect(sum()).toBe(7)
  stop()
})

test("invalidating an equal computed preserves a live effect until its value changes", () => {
  const [n, set] = signal(0)
  const busy = computed(() => n() >= 3)
  let starts = 0, stops = 0
  const stop = mount(() => {
    effect(() => {
      busy()
      starts++
      return () => { stops++ }
    })
  })
  set(1)
  set(2)
  expect([starts, stops]).toEqual([1,0])
  set(3)
  set(4)
  expect([starts, stops]).toEqual([2,1])
  stop()
  expect(stops).toBe(2)
})

test("self-disposal during an update releases the final cleanup and late reads", () => {
  const [done, finish] = signal(false)
  const [value, write] = signal(0)
  let cleanups = 0
  const stop = mount(() => {
    effect(() => {
      if (done()) stop()
      value()
      return () => { cleanups++ }
    })
  })
  finish(true)
  write(1)
  stop()
  expect(cleanups).toBe(2)
})
