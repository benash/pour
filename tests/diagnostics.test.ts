import { profiledMount } from "../src/testing"
import { expect, spyOn, test } from "bun:test"
import { mount } from "../src/framework"
import * as core from "../src/core"
import * as all from "../src"
import { dependencies, measureBindings, resetProfile, withProfiling, withTrace } from "../src/diagnostics"
import { traceBinding } from "../src/template"

test("core exposes three reactivity and three rendering primitives", () => {
  const reactivity = ["signal", "computed", "effect"]
  const rendering = ["html", "render", "each"]
  expect(Object.keys(core).sort()).toEqual([...reactivity, ...rendering].sort())
})

test("the full entry shares the core runtime and adds exactly 11 helpers", () => {
  for (const name of Object.keys(core) as (keyof typeof core)[]) expect(all[name]).toBe(core[name])
  expect(Object.keys(all).filter(k => !Object.hasOwn(core, k)).sort()).toEqual([
    "batch", "bind", "boundary", "classes", "css", "inline", "onCleanup", "onMount", "onUpdate",
    "queryParam", "svg",
  ])
})

test("the default browser bundle omits the opt-in profiling clock", async () => {
  // Build independently, as in production. Bun shares reachable code across entries.
  async function includesClock(entry: string) {
    const build = await Bun.build({
      entrypoints: ["src/" + entry + ".ts"], target: "browser", minify: true,
    })
    if (!build.success) throw new AggregateError(build.logs)
    return (await build.outputs[0].text()).includes("performance.now")
  }
  expect(await includesClock("index")).toBe(false)
  expect(await includesClock("diagnostics")).toBe(true)
})

test("diagnostic windows nest, restore after errors and return the commit result", () => {
  const target = {} as Element
  const log: boolean[] = []
  withTrace((_, changed) => log.push(changed), () => {
    traceBinding(target, false)
    const counts = measureBindings(() => {
      traceBinding(target, true)
      traceBinding(target, false)
      return 7
    })
    expect(counts).toEqual({ checks: 2, writes: 1, skipped: 1, result: 7 })
    expect(() => measureBindings(() => { throw Error("failed") })).toThrow("failed")
    traceBinding(target, true)
  })
  expect(log).toEqual([false,true])
})

test("ordinary mounts skip timing and registration even after a failed profiling session", () => {
  expect(() => withProfiling(() => { throw Error("setup") })).toThrow("setup")
  const [n, set] = core.signal(0)
  let result = 0
  const stop = mount(() => {
    const twice = core.computed(() => n() * 2)
    core.effect(() => { result = twice() }, "Untimed")
  })
  const timer = spyOn(performance, "now")
  try {
    set(3)
    expect(timer).not.toHaveBeenCalled()
    expect(result).toBe(6)
    expect(dependencies().some(row => row.target === "Untimed")).toBe(false)
  } finally {
    timer.mockRestore()
    stop()
  }
})

test("profiling snapshots follow the lifetime of a mounted observer", () => {
  const [n, set] = core.signal(0,"Input")
  const stop = profiledMount(() => core.effect(() => { n() }, "Observer"))
  const find = () => dependencies().find(row => row.target === "Observer")
  expect(find()).toMatchObject({ inputs: ["Input"], runs: 1 })
  resetProfile()
  expect(find()?.runs).toBe(0)
  set(1)
  expect(find()?.runs).toBe(1)
  stop()
  expect(find()).toBeUndefined()
})
