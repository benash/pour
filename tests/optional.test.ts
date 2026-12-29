import { expect, test } from "bun:test"
import * as api from "../src"
import { mount } from "../src/framework"
import * as pairs from "./fixtures"

test("trimmed exports are gone", () => {
  for (const name of ["program", "clock", "connect", "theme", "show", "Stream", "channel", "store", "scheduler", "reactive", "cache", "route", "resource", "on", "context"])
    expect(Object.hasOwn(api, name)).toBe(false)
})

test("a signal per table isolates bills while a shared Map wakes both readers", () => {
  for (const build of [pairs.wholeMap, pairs.perTable]) {
    const orders = build()
    const bills: number[] = []
    const stop = mount(() => api.effect(() => { bills.push(orders.count(7) * 4) }))
    orders.add(8)
    orders.add(7)
    orders.add(8)
    orders.add(7)
    stop()
    orders.add(7)
    expect(orders.count(8)).toBe(2)
    expect(bills).toEqual(build === pairs.wholeMap ? [0,0,4,4,8] : [0,4,8])
  }
})

test("effect-based search retries repeated picks and ignores late results after cancellation", async () => {
  const requests: {signal: AbortSignal, query: string, reply: ReturnType<typeof Promise.withResolvers<string>>}[] = []
  let search!: ReturnType<typeof pairs.menuSearch>
  const stop = mount(() => {
    search = pairs.menuSearch((signal, query) => {
      const reply = Promise.withResolvers<string>()
      requests.push({signal, query, reply})
      return reply.promise
    })
  })
  try {
    search.pick("Latte")
    search.pick(" Tea ")
    expect(requests[0].signal.aborted).toBe(true)
    requests[1].reply.reject(Error("Offline"))
    await Promise.resolve()
    expect(search.result()).toBe("Try again")
    search.pick("Tea")
    expect(requests.map(r => r.query)).toEqual(["Latte","Tea","Tea"])
    requests[2].reply.resolve("Mint tea")
    await Promise.resolve()
    requests[0].reply.resolve("Late latte")
    await Promise.resolve()
    expect(search.result()).toBe("Mint tea")
    search.pick("Chai")
    search.type(" ")
    expect(requests[3].signal.aborted).toBe(true)
    requests[3].reply.reject(Error("Late rejection"))
    await Promise.resolve()
    expect(search.result()).toBe("Idle")
    search.pick("Mocha")
  } finally { stop() }
  expect(requests[4].signal.aborted).toBe(true)
})

test("typing coalesces and pending edits cannot override picks or survive disposal", async () => {
  const calls: string[] = []
  let search!: ReturnType<typeof pairs.menuSearch>
  const stop = mount(() => {
    search = pairs.menuSearch(async (_,q) => { calls.push(q); return q })
  })
  try {
    search.type("l")
    search.type("lat")
    expect(calls).toEqual([])
    await Bun.sleep(335)
    search.type("mo")
    search.pick("Chai")
    await Bun.sleep(335)
    expect(search.result()).toBe("Chai")
    search.type("latte")
  } finally { stop() }
  await Bun.sleep(335)
  expect(calls).toEqual(["lat","Chai"])
})

test("the structured error reports just the loop while the fallback includes context", () => {
  expect(pairs.withReactiveCycleError()).toBe("Bill → Bill")
  expect(pairs.withoutReactiveCycleError()).toBe("ReactiveCycleError: Reactive cycle in Bill (Root), recursive read. Bill → Bill")
})
