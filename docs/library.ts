import * as api from "../src"

async function measure() {
  const build = await Bun.build({
    entrypoints: ["src/index.ts"],
    target: "browser", minify: true, metafile: true,
  })
  if (!build.success || !build.metafile) throw new AggregateError(build.logs)
  const bytes = new Uint8Array(await build.outputs[0].arrayBuffer())
  return {
    files: Object.keys(build.metafile.inputs),
    bytes: bytes.length, gzip: Bun.gzipSync(bytes).length,
  }
}

export async function library() {
  const full = await measure()
  const files: Record<string, string> = {}
  const definitions: Record<string, { path: string, line: number }> = {}
  const names = Object.keys(api)
  for (const path of full.files) {
    if (!path.startsWith("src/") || !path.endsWith(".ts")) throw Error("Unexpected input " + path)
    const text = files[path] = await Bun.file(path).text()
    text.split("\n").forEach((line, i) => {
      const name = /^export function (\w+)/.exec(line)?.[1]
      if (name && names.includes(name)) definitions[name] = { path, line: i + 1 }
    })
  }
  for (const name of names) if (!definitions[name]) throw Error("Missing source for " + name)
  return {
    full, files, definitions,
    count: names.length,
    lines: Object.values(files).reduce((n, text) => n + text.split("\n").filter(line => line.trim()).length, 0),
  }
}
