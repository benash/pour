export async function buildChecks() {
  const build = await Bun.build({ entrypoints: ["tools/browser-checks.ts"], target: "browser" })
  if (!build.success) throw new AggregateError(build.logs, "Browser checks failed to build")
  const js = await build.outputs[0].text()
  return `<!doctype html><meta charset="utf-8"><title>Browser checks</title><link rel="icon" href="data:,">
    <body>Running browser checks…<script type="module">${js.replace(/<\/script/gi, "<\\/script")}</script>`
}

if (import.meta.main) await Bun.write(".build/checks.html", await buildChecks())
