import { profiledMount } from "../src/testing"
import { expect, test } from "bun:test"
import {
  computed, dependencies, drain, effect, inComponent, ReactiveCycleError, signal,
} from "../src/framework"

function diagnostic(run: () => void) {
  try { run() }
  catch (error) {
    if (error instanceof ReactiveCycleError) return error
    throw error
  }
  throw Error("Expected a cycle")
}

test("feedback traces follow writes through computed values and preserve the component path", () => {
  const before = dependencies().length
  const error = diagnostic(() => profiledMount(() => inComponent("Café", () => inComponent("Ticket", () => {
    const [cups, setCups] = signal(1, "Cups")
    const [price, setPrice] = signal(0, "Price")
    const charge = computed(() => price() + 1, "Charge")
    effect(() => setPrice(cups()), "Price order")
    effect(() => setCups(charge()), "Change cups")
  }))))
  expect(error.component).toBe("Café / Ticket")
  expect(error.target).toBe("Price order")
  expect(error.path).toEqual(["Price order", "Price", "Charge", "Change cups", "Cups", "Price order"])
  expect(error.limit).toBe(100)
  expect(dependencies().length).toBe(before)
})

test("recursive reads report only the cycle, even under a wrapper", () => {
  const [loop, enable] = signal(true)
  const first: () => number = computed(() => loop() ? second() : 12, "Total")
  const second = computed(() => first(), "Tax")
  const wrapper = computed(() => first(), "Display")
  const error = diagnostic(wrapper)
  expect(error.path).toEqual(["Total", "Tax", "Total"])
  expect(error.limit).toBeUndefined()
  enable(false)
  expect(wrapper()).toBe(12)
})

test("one repeating effect reports the signal that actually changed", () => {
  const [value, write] = signal(0, "Pending")
  const [other] = signal(20, "Unrelated")
  const error = diagnostic(() => effect(() => write(value() + other()), "Submit"))
  expect(error.path).toEqual(["Submit", "Pending", "Submit"])
  write(2)
  expect(value()).toBe(2)
})

test("plain queued jobs report their function and scope and release the queue", () => {
  const queue = new Set<() => void>()
  function refresh() { queue.add(refresh) }
  queue.add(refresh)
  const error = diagnostic(() => inComponent("Menu", () => drain(queue)))
  expect(error.component).toBe("Menu")
  expect(error.target).toBe("refresh")
  expect(queue.size).toBe(0)
})
