import { expect, test } from "bun:test"
import * as api from "../src"
import * as demos from "../docs/demos"
import { groups, basics, demosByHash, recipes } from "../docs/catalog"
import { sources } from "../docs/build"
import { fullCode } from "../docs/code"
import { returning } from "../docs/returning"
import { mount } from "../src/framework"
import { Template } from "../src/template"

test("function calls and JSX use the same card, child and footer templates", async () => {
  const children = (view: Template) => view.values.filter(value => value instanceof Template)
  const card = children(demos.functionCard())[0]
  const parts = children(card)
  expect(parts).toHaveLength(2)
  const order = children(demos.jsxCard())[0]
  expect(order.parts).toBe(card.parts)
  expect(children(order)).toHaveLength(2)
  children(order).forEach((child, i) => expect(child.parts).toBe(parts[i].parts))

  const snippets = await sources()
  for (const id of ["functionCard", "jsxCard"] as const) {
    const tsx = id === "jsxCard"
    const source = fullCode(snippets[id])
    const js = new Bun.Transpiler({ loader: tsx ? "tsx" : "ts" }).transformSync(source)
    for (const name of ["Card", "Quantity", "Total"]) expect(js).toContain("function " + name + "(")
    expect(js.includes("const order = compose(Card,")).toBe(tsx)
    expect(js).not.toContain("react/jsx-runtime")
  }
})

test("the guide covers every primitive once and pairs each live example with its source", async () => {
  const names = groups.flatMap(([, names]) => [...names])
  expect(Object.keys(api).sort()).toEqual(names.sort())
  const snippets = await sources()
  expect(Object.keys(snippets).sort()).toEqual(Object.keys(demos).sort())
  for (const name of names) {
    const [id, definition, hint] = basics[name]
    expect(typeof demos[id]).toBe("function")
    expect(definition).toBeTruthy()
    expect(hint).toBeTruthy()
    expect(snippets[id]).toContain("return ")
    expect(fullCode(snippets[id]).split("\n")[0]).toMatch(new RegExp("\\b" + name + "\\b"))
  }
})

test("a helper can register cleanup before its caller finishes setup", () => {
  const calls: string[] = []
  function acquire() {
    api.onCleanup(() => { calls.push("helper") })
  }
  const start = returning(() => {
    acquire()
    return { view: {} as Node, cleanup: () => { calls.push("caller") } }
  })
  const stop = mount(() => start())
  expect(calls).toEqual([])
  stop()
  stop()
  expect(calls).toEqual(["helper", "caller"])

  calls.length = 0
  const fail = returning(() => {
    acquire()
    throw Error("Printer offline")
  })
  expect(() => mount(fail)).toThrow("Printer offline")
  expect(calls).toEqual(["helper"])
})


test("guide statistics and source links cover the browser library", async () => {
  const { library } = await import("../docs/library")
  const { definitions, files, count, full, lines } = await library()
  expect(count).toBe(Object.keys(api).length)
  expect(lines).toBeGreaterThan(0)
  expect(full.gzip).toBeGreaterThan(0)
  expect(full.gzip).toBeLessThan(full.bytes)
  for (const name of Object.keys(api)) {
    const { path, line } = definitions[name]
    expect(files[path].split("\n")[line - 1]).toContain("export function " + name)
  }
})

test("each cookbook link opens a live example with the library import", async () => {
  const snippets = await sources()
  const ids: string[] = [...Object.values(basics).map(([id]) => id), ...recipes.map(r => r.demo)]
  expect(ids.sort()).toEqual(Object.keys(demos).sort())
  for (const recipe of recipes) {
    const {slug, demo, title, category, hint} = recipe
    expect(demosByHash.get("#" + slug)).toBe(recipe)
    expect(Object.hasOwn(basics, slug)).toBe(false)
    expect(category && title && hint).toBeTruthy()
    expect(typeof demos[demo]).toBe("function")
    expect(fullCode(snippets[demo]).split("\n").find(line => line.startsWith("import "))).toEndWith('from "../src"')
  }
})
