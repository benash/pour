import { expect, test } from "bun:test"
import { signal } from "../src"
import { mount } from "../src/framework"
import { latestRequest } from "../docs/latestRequest"

// Let zero-delay loaders start and promise handlers settle.
const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0))

function setup<T>(load: (key: string, abort: AbortSignal) => Promise<T>) {
  const [key, setKey] = signal<string | null>(null)
  let request!: ReturnType<typeof latestRequest<string, T>>
  const stop = mount(() => { request = latestRequest(key, load) })
  return { ...request, setKey, stop }
}

test("late successes and failures cannot replace a newer result, even if the loader ignores abort", async () => {
  const replies = Array.from({length: 3}, () => Promise.withResolvers<string>())
  const signals: AbortSignal[] = []
  const { state, setKey, stop } = setup((key, abort) => {
    signals.push(abort)
    return replies[Number(key)].promise
  })
  try {
    for (const key of ["0", "1", "2"]) {
      setKey(key)
      expect(state()).toEqual({status:"loading"})
      await tick()
    }
    expect(signals.map(s => s.aborted)).toEqual([true,true,false])
    replies[2].resolve("latest")
    await tick()
    replies[0].resolve("late")
    replies[1].reject(Error("late error"))
    await tick()
    expect(state()).toEqual({status:"ready",data:"latest"})
  } finally { stop() }
})

test("retry replaces a failed request and clears stale data without changing the key", async () => {
  const signals: AbortSignal[] = []
  const { state, retry, setKey, stop } = setup((key, abort) => {
    signals.push(abort)
    if (signals.length === 1) throw Error("offline")
    if (signals.length === 2) return Promise.reject(undefined)
    return Promise.resolve(undefined)
  })
  try {
    retry()
    expect(state()).toEqual({status:"idle"})
    setKey("lake")
    await tick()
    expect(state()).toMatchObject({status:"failed",error:Error("offline")})
    retry()
    expect(state()).toEqual({status:"loading"})
    await tick()
    expect(state()).toEqual({status:"failed",error:undefined})
    retry()
    await tick()
    expect(state()).toEqual({status:"ready",data:undefined})
    expect(signals.map(s => s.aborted)).toEqual([true,true,false])
    retry()
    expect(state()).toEqual({status:"loading"})
  } finally { stop() }
})

test("clearing and disposal abort pending work and suppress late publication", async () => {
  const pending = Promise.withResolvers<string>()
  const signals: AbortSignal[] = []
  const { state, setKey, retry, stop } = setup((_, abort) => {
    signals.push(abort)
    return pending.promise
  })
  setKey("ridge")
  await tick()
  setKey(null)
  expect(signals[0].aborted).toBe(true)
  expect(state()).toEqual({status:"idle"})
  setKey("forest")
  await tick()
  stop()
  expect(signals[1].aborted).toBe(true)
  const last = state()
  pending.resolve("late")
  retry()
  setKey("lake")
  await tick()
  expect(state()).toBe(last)
  expect(signals).toHaveLength(2)
})

test("only the selected key restarts work, including when other signals are read inside load", async () => {
  const [selection, setSelection] = signal({id:"ridge"})
  const [other, setOther] = signal(0)
  const calls: string[] = []
  const stop = mount(() => {
    latestRequest(() => selection().id, async id => { calls.push(id); return other() })
  })
  try {
    setSelection({id:"lake"})
    await tick()
    setSelection({id:"lake"})
    setOther(1)
    await tick()
    expect(calls).toEqual(["lake"])
    setSelection({id:"forest"})
  } finally { stop() }
  await tick()
  expect(calls).toEqual(["lake"])
})
