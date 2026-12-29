import { profiledMount } from "../src/testing"
import { expect, test } from "bun:test"
import { batch, computed, signal, effect } from "../src/framework"

test("conditional subscriptions, nested memoization, batching and disposal", () => {
  const [left, select] = signal(true)
  const [a, setA] = signal(1)
  const [b, setB] = signal(4)
  const selected = computed(() => left() ? a() : b())
  const double = computed(() => selected() * 2)
  const log: number[] = []
  const stop = effect(() => { log.push(selected() + double()) })
  batch(() => { setA(2); setA(3) })
  select(false)
  setA(6)
  setB(4)
  setB(5)
  stop()
  setB(6)
  expect(log).toEqual([3, 9, 12, 15])
})

import { keyed, dependencies } from "../src/framework"

test("unmount releases row subscriptions and ignores pending replies", async () => {
  const [rows,set] = signal(["a","b"])
  const reply = Promise.withResolvers<void>()
  let completed = false
  const dispose = profiledMount(() => {
    keyed(rows,x => x,read => effect(() => {read()}, "row"))
    effect(() => {
      let active = true
      void reply.promise.then(() => { if (active) completed = true })
      return () => { active = false }
    })
  })
  set(["b"])
  expect(dependencies().filter(node => node.target === "row").length).toBe(1)
  dispose()
  reply.resolve()
  await reply.promise
  expect(completed).toBe(false)
  expect(dependencies()).toEqual([])
})
