import { expect, test } from "bun:test"
import { effect, guardEvent, mount, onMount, signal, withErrorHandler } from "../src/framework"

test("an update failure reaches the nearest handler and siblings keep running", () => {
  const [count, set] = signal(0)
  const calls: string[] = []
  const stop = mount(() => {
    withErrorHandler(() => calls.push("outer"), () => {
      withErrorHandler(() => calls.push("inner"), () => {
        effect(() => { if (count()) throw Error("broken") })
      })
      effect(() => { calls.push("sibling " + count()) })
    })
  })
  set(1)
  stop()
  set(2)
  expect(calls).toEqual(["sibling 0", "inner", "sibling 1"])
})

test("mount errors and returned event rejections respect the installed scope", async () => {
  const seen: unknown[] = []
  let listener!: EventListener
  const stop = mount(() => withErrorHandler(error => seen.push(error), () => {
    onMount(() => { throw "mount" })
    listener = guardEvent(async () => { throw "click" })
  }))
  await Promise.resolve()
  listener(new Event("click"))
  await Promise.resolve()
  listener(new Event("click"))
  stop()
  await Promise.resolve()
  expect(seen).toEqual(["mount", "click"])
})

test("updates outside a boundary still surface errors", () => {
  const [count, set] = signal(0)
  const stop = mount(() => effect(() => { if (count()) throw Error("unhandled") }))
  expect(() => set(1)).toThrow("unhandled")
  stop()
})
