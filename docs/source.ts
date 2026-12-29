import { highlight } from "./highlight"
import type { library } from "./library"

declare const DOC_LIBRARY: Awaited<ReturnType<typeof library>>

export function showLibrary() {
  const { count, lines, full, definitions, files } = DOC_LIBRARY
  const size = (bytes: number) => (bytes / 1024).toFixed(1) + " KiB"
  const summary = document.querySelector(".library")!
  const metrics = [
    [count, "primitives", "One library import"],
    [lines.toLocaleString("en-US"), "nonblank lines", full.files.length + " TypeScript files"],
    [size(full.bytes), "minified", "Browser bundle"],
    [size(full.gzip), "gzipped", "Minified + gzip"],
  ] as const
  for (const [value, label, detail] of metrics) {
    const cell = document.createElement("div")
    const number = document.createElement("strong")
    const note = document.createElement("small")
    number.textContent = String(value)
    note.textContent = String(detail)
    cell.append(number, label, note)
    summary.append(cell)
  }

  const panel = document.querySelector<HTMLDetailsElement>("#source")!
  const links = panel.querySelector(".files")!
  const code = panel.querySelector("code")!
  const fileId = (path: string) => "#source-" + path.split("/").pop()
  for (const path of Object.keys(files).sort()) {
    const link = document.createElement("a")
    link.href = fileId(path)
    link.textContent = path.split("/").pop()!
    links.append(link)
  }
  function openSource() {
    const key = location.hash.slice("#source-".length)
    const definition = Object.hasOwn(definitions, key) ? definitions[key] : undefined
    const path = definition?.path ?? Object.keys(files).find(file => fileId(file) === location.hash)
    if (!location.hash.startsWith("#source-") || !path) return
    panel.open = true
    panel.querySelector("b")!.textContent = path
    for (const link of links.querySelectorAll("a")) link.setAttribute("aria-current", String(link.hash === fileId(path)))
    code.replaceChildren()
    for (const [i, line] of files[path].split("\n").entries()) {
      const row = document.createElement("span")
      row.dataset.line = String(i + 1)
      if (i + 1 === definition?.line) row.className = "definition"
      row.append(highlight(line))
      code.append(row)
    }
    panel.scrollIntoView()
    const target = code.querySelector<HTMLElement>(".definition")
    code.parentElement!.scrollTop = target ? target.offsetTop - 40 : 0
  }
  panel.ontoggle = () => {
    if (panel.open && !code.childNodes.length) location.hash = "source-index.ts"
  }
  window.addEventListener("hashchange", openSource)
  document.addEventListener("click", e => {
    const link = e.target instanceof Element && e.target.closest("a")
    if (link && link.hash === location.hash && link.hash.startsWith("#source-")) openSource()
  })
  openSource()
}
