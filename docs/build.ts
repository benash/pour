import { library } from "./library"
import { basics, recipes } from "./catalog"
import { fullCode } from "./code"

export async function sources() {
  const files = ["docs/basics.ts", "docs/demos.ts", "docs/composition.tsx", "docs/examples.ts"]
  const snippets = await Promise.all(files.map(async file => examples(await Bun.file(file).text())))
  // Standalone examples include the helpers they call.
  const helpers: Partial<Record<keyof typeof import("./demos"), string>> = {
    returnedTimer: "returning", failedSetup: "returning", orderMatch: "match",
    progressStyles: "inlineCss", checkDepartures: "latestRequest",
  }
  const helperCode = new Map(await Promise.all([...new Set(Object.values(helpers))].map(async name => {
    const file = await Bun.file("docs/" + name + ".ts").text()
    const start = file.indexOf("export function " + name)
    if (start < 0) throw Error("Missing guide helper " + name)
    return [name, file.slice(start + "export ".length).trimEnd()] as const
  })))
  async function moduleBody(file: string) {
    const source = await Bun.file("docs/" + file).text()
    return source.replace(/^import .*$/gm, "").replace(/^export /gm, "").trim()
  }
  const parts = await moduleBody("cardParts.ts")
  const factory = await moduleBody("compose.ts")
  const selected: Record<string, string> = {}
  const ids = [...Object.values(basics).map(([id]) => id), ...recipes.map(r => r.demo)]
  for (const id of ids) {
    const found = snippets.filter(s => Object.hasOwn(s, id))
    if (found.length !== 1) throw Error("Expected a unique source for " + id)
    const body = found[0][id]
    if (id === "functionCard" || id === "jsxCard") {
      const helpers = id === "jsxCard" ? parts + "\n\n" + factory : parts
      selected[id] = body + "\n\n// Study helpers\n" + helpers
      continue
    }
    const helper = helpers[id]
    selected[id] = helper ? body + "\n\n// Guide helper\n" + helperCode.get(helper) : body
  }
  return selected
}

export async function buildDocs() {
  const snippets = await sources()
  const transpiler = new Bun.Transpiler({ loader: "tsx" })
  const build = await Bun.build({
    entrypoints: ["docs/guide.ts"], target: "browser", minify: true,
    define: {
      DOC_LIBRARY: JSON.stringify(await library()),
      DOC_SOURCE: JSON.stringify(snippets),
      DOC_JS: JSON.stringify(transpiler.transformSync(fullCode(snippets.jsxCard))),
    },
  })
  if (!build.success) throw new AggregateError(build.logs)
  return {
    js: await build.outputs[0].text(),
    html: await Bun.file("docs/index.html").text(),
    css: await Bun.file("docs/guide.css").text(),
  }
}

if (import.meta.main) {
  const { js, html, css } = await buildDocs()
  const path = ".build/site/"
  await Bun.write(path + ".nojekyll", "")
  await Bun.write(path + "index.html", html)
  for (const file of new Bun.Glob("samples/*.json").scanSync({ cwd: "docs" }))
    await Bun.write(path + file, Bun.file("docs/" + file))
  await Bun.write(path + "guide.css", css)
  await Bun.write(path + "guide.js", js)
}


function examples(source: string) {
  return Object.fromEntries(Array.from(source.matchAll(/^export function (\w+)\(\) \{\n([\s\S]*?)^\}/gm),
    ([,name,body]) => [name, body.trimEnd().replace(/^  /gm, "")]))
}
