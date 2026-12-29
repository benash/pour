import { expect, test } from "bun:test"
import { batch, computed, effect, mount, signal } from "../src/framework"
import { stationary } from "../src/list"

test("a cart tracks membership and only the quantities of current products", () => {
  const [tea, addTea] = signal(1)
  const [cake, addCake] = signal(2)
  const [cart, set] = signal([tea])
  const seen: number[] = []
  const stop = mount(() => effect(() => {
    seen.push(cart().reduce((sum, qty) => sum + qty(), 0))
  }))
  addCake(3)
  set.update(items => [...items, cake])
  addTea(2)
  set([tea])
  addCake(4)
  stop()
  expect(seen).toEqual([1, 4, 5, 2])
})

test("a computed Map lookup skips unrelated effects on replacement", () => {
  const [stock, set] = signal(new Map<string, number>())
  const seen: number[] = []
  let reads = 0
  const stop = mount(() => {
    const tea = computed(() => {
      reads++
      return stock().get("Tea") ?? 0
    })
    effect(() => { seen.push(tea()) })
  })
  set.update(items => new Map(items).set("Milk", 2))
  set.update(items => new Map(items).set("Tea", 3))
  set(new Map())
  stop()
  expect(reads).toBe(4)
  expect(seen).toEqual([0, 3, 0])
})

test("nested batches publish a consistent diamond once and stop after disposal", () => {
  const [x, set] = signal(0)
  const seen: number[] = []
  const stop = mount(() => {
    const twice = computed(() => 2*x()), triple = computed(() => 3*x())
    effect(() => { seen.push(twice() + triple()) })
  })
  batch(() => { set(1); batch(() => set(2)) })
  stop()
  set(3)
  expect(seen).toEqual([0, 10])
})

test("cycles fail predictably and later batches still work", () => {
  const read: () => number = computed(() => read(), "recursive")
  expect(read).toThrow("Reactive cycle in recursive")
  const [x, set] = signal(0)
  expect(() => effect(() => set(x()+1))).toThrow("Reactive cycle")
  let last = 0
  const stop = effect(() => { last = x() })
  batch(() => { set(7); set(8) })
  stop()
  expect(last).toBe(8)
})

test("stationary rows match an exhaustive optimum across all six-row permutations", () => {
  const original = [0,1,2,3,4,5]
  function visit(order: number[], left: number[]) {
    if (left.length) {
      for (const row of left) visit([...order, row], left.filter(n => n !== row))
      return
    }
    const keep = stationary(original, order)
    const retained = order.filter(n => keep.has(n))
    expect(retained).toEqual(original.filter(n => keep.has(n)))
    // Independent quadratic reference for the longest increasing subsequence.
    const lengths: number[] = []
    order.forEach((n, i) => {
      lengths[i] = 1 + Math.max(0, ...lengths.filter((_, j) => order[j] < n))
    })
    expect(keep.size).toBe(Math.max(...lengths))
  }
  visit([], original)
  expect(stationary(original, [9, 3, 4, 1, 5, 10]).size).toBe(3)
})
