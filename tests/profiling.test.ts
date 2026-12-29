import { profiledMount } from "../src/testing"
import { test, expect } from "bun:test"
import { computed, dependencies, effect, inComponent, keyed, resetProfile, signal } from "../src/framework"
import { recordEffect } from "../src/testing"

test("component paths and profile counters follow keyed children until disposal", () => {
  const [items, set] = signal<number[]>([])
  const [cups, pour] = signal(0, "Cups")
  const stop = profiledMount(() => inComponent("Parent", () =>
    keyed(items, n => n, item => inComponent("Row " + item(), () => {
      const full = computed(() => cups() >= 3, "Full")
      effect(() => { full() })
    }))))
  set([1])
  const rows = () => dependencies().filter(row => row.component === "Parent / Row 1")
  expect(rows()).toHaveLength(2)
  resetProfile()
  pour(1)
  pour(3)
  expect(rows().find(row => row.target === "Full")).toMatchObject({
    inputs: ["Cups"], runs: 2, unchanged: 1,
  })
  set([])
  expect(rows()).toHaveLength(0)
  stop()
})

test("recording stops independently of the source", () => {
  const [read, set] = signal(0)
  const log = recordEffect(read)
  set(1)
  log.stop()
  set(2)
  expect(log.values).toEqual([0,1])
})
