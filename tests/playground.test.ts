import { profiledMount } from "../src/testing"
import { menuSearch } from "./fixtures"
import { expect, test } from "bun:test"
import { onMount, onUpdate, computed, effect, signal } from "../src"
import { inComponent, withErrorHandler, batch, branch, dependencies, keyed, mount, onCleanup } from "../src/framework"

test("keyed rows keep identity and track new items and positions together", () => {
  const a = { id: 1, name: "A" }, b = { id: 2, name: "B" }
  const [items, set] = signal([a, b])
  const before = dependencies().length
  const disposed: number[] = []
  let rows: string[][] = []
  const stop = profiledMount(() => {
    keyed(items, x => x.id, (read, index) => {
      const id = read().id
      const log: string[] = []
      effect(() => { log.push(read().name + index()) })
      onCleanup(() => disposed.push(id))
      return log
    }, ordered => { rows = ordered })
  })
  const [first, second] = rows
  set([b, { ...a, name: "Tea" }])
  expect(rows[0]).toBe(second)
  expect(rows[1]).toBe(first)
  expect(first).toEqual(["A0", "Tea1"])
  expect(second).toEqual(["B1", "B0"])
  expect(disposed).toEqual([])
  set([b])
  expect(disposed).toEqual([1])
  set([])
  expect(rows).toEqual([])
  set([a])
  expect(rows[0]).not.toBe(first)
  stop()
  expect(disposed).toEqual([1, 2, 1])
  expect(dependencies().length).toBe(before)
})

test("duplicate keys leave the previous rows intact and the list can recover", () => {
  const [items, set] = signal([1])
  let mounts = 0
  let rows: number[] = []
  const stop = mount(() => {
    keyed(items, id => id, read => { mounts++; return read() }, next => { rows = next })
  })
  expect(() => set([2, 2])).toThrow("Duplicate list key")
  expect(mounts).toBe(1)
  expect(rows).toEqual([1])
  set([2, 1])
  expect(rows).toEqual([2, 1])
  expect(mounts).toBe(2)
  stop()
})

test("a failing row releases other new rows before the next update", () => {
  const [items, set] = signal([1])
  const live = new Set<number>()
  const stop = mount(() => {
    keyed(items, id => id, read => {
      const id = read()
      live.add(id)
      onCleanup(() => { live.delete(id) })
      if (id === 3) throw Error("broken row")
    })
  })
  expect(() => set([2, 3])).toThrow("broken row")
  expect([...live]).toEqual([1])
  set([2])
  expect([...live]).toEqual([2])
  stop()
  expect(live.size).toBe(0)
})

test("conditional branches switch only when the predicate changes", () => {
  const [quantity, set] = signal(0)
  const [price, changePrice] = signal(3)
  const events: string[] = []
  const stop = mount(() => {
    branch(() => quantity() > 0, active => {
      const name = active ? "receipt" : "empty"
      events.push("mount " + name)
      onCleanup(() => events.push("stop " + name))
      if (active) effect(() => { events.push(String(quantity() * price())) })
    })
  })
  set(1)
  set(2)
  changePrice(4)
  batch(() => { set(0); changePrice(6) })
  stop()
  set(1)
  expect(events).toEqual([
    "mount empty", "stop empty", "mount receipt", "3", "6", "8",
    "stop receipt", "mount empty", "stop empty",
  ])
})

test("removing a branch disposes nested subscriptions, including after remount", () => {
  const [open, toggle] = signal(false)
  const [orders, record] = signal(0)
  const before = dependencies().length
  let total = 0
  const stop = profiledMount(() => {
    branch(open, active => {
      if (active) branch(() => true, () => {
        onUpdate(orders, (next, previous) => { total += next - previous })
      })
    })
  })
  for (let i = 0; i < 50; i++) {
    toggle(true)
    record(orders() + 1)
    toggle(false)
    record(orders() + 10)
  }
  toggle(true)
  stop()
  record(orders() + 100)
  expect(total).toBe(50)
  expect(dependencies().length).toBe(before)
})

test("replacing a cart item detaches its old quantity signal", () => {
  const [cups, add] = signal(1)
  const [next, change] = signal(4)
  const [item, replace] = signal({ cups })
  const totals: number[] = []
  const stop = mount(() => {
    const total = computed(() => item().cups() * 3)
    effect(() => { totals.push(total()) })
  })
  add(2)
  replace({ cups: next })
  add(8)
  change(5)
  stop()
  change(6)
  expect(totals).toEqual([3, 6, 12, 15])
})

test("a pending effect is discarded when stopped inside a batch", () => {
  const [count, set] = signal(0)
  const values: number[] = []
  const stop = effect(() => { values.push(count()) })
  batch(() => { set(1); stop() })
  expect(values).toEqual([0])
})

test("a signal writer cannot take ownership of rows, branches or update hooks", () => {
  const [open, set] = signal(false)
  const [count, change] = signal(0)
  const seen: string[] = []
  function child(name: string) {
    effect(() => { seen.push(name + count()) })
    onCleanup(() => { seen.push("stop " + name) })
  }
  const stop = mount(() => {
    keyed(() => open() ? [1] : [], id => id, () => child("row"))
    branch(open, yes => { if (yes) child("branch") })
    onUpdate(open, () => child("update"))
  })
  const stopWriter = mount(() => set(true))
  stopWriter()
  change(1)
  expect(seen).toEqual(["row0", "branch0", "update0", "row1", "branch1", "update1"])
  stop()
  change(2)
  expect(seen.slice(6).sort()).toEqual(["stop branch", "stop row", "stop update"])
})

test("a hook closing its own view releases work registered after disposal", async () => {
  for (const hook of ["mount", "update"]) {
    const [value, set] = signal(0)
    const log: string[] = []
    function close() {
      stop()
      effect(() => { log.push("read " + value()) })
      return () => { log.push("clean") }
    }
    const stop = mount(() => {
      if (hook === "mount") onMount(close)
      else onUpdate(value, close)
    })
    set(1)
    await Promise.resolve()
    set(2)
    stop()
    expect(log).toEqual(["read 1", "clean"])
  }
})

test("mount hooks can be cancelled and own nested effects and cleanup", async () => {
  const events: string[] = []
  const [count, set] = signal(0)
  const setup = () => onMount(() => {
    effect(() => { events.push(String(count())) })
    return () => { events.push("disposed") }
  })
  mount(setup)()
  const stop = mount(setup)
  expect(events).toEqual([])
  await Promise.resolve()
  set(1)
  stop()
  set(2)
  expect(events).toEqual(["0", "1", "disposed"])
})

test("updates skip initial and equal values, isolate reads and replace prior work", () => {
  const events: string[] = []
  const [count, set] = signal(0)
  const [label, rename] = signal("A")
  const before = dependencies().length
  const stop = profiledMount(() => onUpdate(() => count() % 2, (next, previous) => {
    events.push(label() + previous + "→" + next)
    effect(() => { events.push(label()) })
    return () => { events.push("stop") }
  }))
  set(2)
  set(3)
  rename("B")
  set(4)
  stop()
  rename("C")
  set(5)
  expect(events).toEqual(["A0→1", "A", "B", "stop", "B1→0", "B", "stop"])
  expect(dependencies().length).toBe(before)
})

test("deferred rows keep their diagnostics path and nearest error handler", async () => {
  const [rows, set] = signal<string[]>([])
  const failures: string[] = []
  const stop = profiledMount(() => inComponent("Station", () => {
    withErrorHandler(() => failures.push("outer"), () => {
      onMount(() => { throw Error("setup") })
      withErrorHandler(() => failures.push("inner"), () => {
        keyed(rows, row => row, () => {
          effect(() => { rows() }, "ticket")
          onMount(() => { throw Error("row") })
        })
      })
    })
  }))
  inComponent("Caller", () => set(["one"]))
  await Promise.resolve()
  expect(failures).toEqual(["outer", "inner"])
  expect(dependencies().find(d => d.target === "ticket")?.component).toBe("Station")
  stop()
})

test("throwing setup restores the surrounding error handler and diagnostic path", async () => {
  const failures: string[] = []
  const stop = profiledMount(() => inComponent("Parent", () => {
    withErrorHandler(() => failures.push("parent"), () => {
      expect(() => inComponent("Child", () =>
        withErrorHandler(() => failures.push("child"), () => { throw Error("setup") })
      )).toThrow("setup")
      effect(() => {}, "after setup")
      onMount(() => { throw Error("later") })
    })
  }))
  await Promise.resolve()
  expect(failures).toEqual(["parent"])
  expect(dependencies().find(d => d.target === "after setup")?.component).toBe("Parent")
  stop()
})

test("functional writes apply a reducer and skip equal results", () => {
  const [count, set] = signal(0)
  const change = (delta: number) => set.update(n => Math.max(0, n + delta))
  const log: number[] = []
  const stop = mount(() => effect(() => { log.push(count()) }))
  change(-1)
  change(3)
  change(-1)
  expect(log).toEqual([0,3,2])
  stop()
})

test("menu search ignores stale successes and failures even if the loader ignores abort", async () => {
  const replies = Array.from({ length: 4 }, () => Promise.withResolvers<string>())
  const requests: AbortSignal[] = []
  let search!: ReturnType<typeof menuSearch>
  const stop = mount(() => {
    search = menuSearch(abort => replies[requests.push(abort) - 1].promise)
  })
  for (const q of ["latte", "mocha", "tea"]) search.pick(q)
  expect(requests.map(r => r.aborted)).toEqual([true, true, false])
  replies[2].resolve("Tea")
  await Promise.resolve()
  replies[0].resolve("Latte")
  replies[1].reject(Error("offline"))
  await Promise.resolve()
  expect(search.result()).toBe("Tea")
  search.pick("water")
  const before = search.result()
  stop()
  expect(requests[3].aborted).toBe(true)
  replies[3].resolve("Water")
  await Promise.resolve()
  expect(search.result()).toBe(before)
})
