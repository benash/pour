import { showLibrary } from "./source"
import { render } from "../src"
import { fullCode, importsFor } from "./code"
import * as demos from "./demos"
import { groups, basics, cookbook, demosByHash, recipes, type Demo } from "./catalog"
import { highlight } from "./highlight"

declare const DOC_SOURCE: Record<keyof typeof demos, string>
declare const DOC_JS: string
const source = DOC_SOURCE
const menu = document.querySelector("nav")!
const jump = document.querySelector("select")!
const index = new Map<HTMLElement, HTMLAnchorElement>()

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = "") {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  return node
}

function example(id: Demo, tryIt: string, label: string) {
  const panel = el("div", "panel")
  const codeBox = el("div", "codeBox")
  const toolbar = el("div", "tools")
  const expand = el("button", "", "Full code")
  toolbar.append(el("b", "", "TypeScript"), expand)
  const javascript = id === "jsxCard" ? DOC_JS : undefined
  const compiledJS = el("button", "", "Show JS")
  if (javascript) toolbar.append(compiledJS)
  const pre = el("pre")
  const code = el("code")
  pre.append(code)
  codeBox.append(toolbar, pre)
  const preview = el("div", "preview")
  const controls = el("div", "tools")
  const reset = el("button", "", "↻ Reset")
  reset.setAttribute("aria-label", "Reset " + label)
  controls.append(el("b", "", "Live example"), reset)
  const stage = el("div", "stage")
  const hint = el("p", "hint")
  preview.append(controls, stage, hint)
  panel.append(codeBox, preview)
  let full = false
  let showJS = false
  let stop: (() => void) | undefined
  function drawCode() {
    const body = source[id]
    const focus = id === "fetchCustomer"
    panel.classList.toggle("monitor", focus || source[id].includes("// Study helpers") || [
      "reactiveHTML", "templateReuse", "positionTrap", "compareLists", "rowMoves",
      "compareClasses", "compareStyles", "progressStyles", "dualCss", "bareTicket", "sheetTicket", "reactiveCss", "cssTheme", "responsiveTicket", "scopedRules", "svgFragments", "svgTemplates", "keyboardSave", "compareBinding",
      "shareState", "counters", "bulkSelect", "editDraft", "pagedOrders", "sortOrders", "compareBoundary", "notificationShelf",
      "lateReply", "requestLifecycle", "compareQueryParam",
      "stockSignals", "cartSignals", "compareBatch",
      "nestedStations", "editHistory", "filterMenu", "pendingTicket", "cleanupLifetime", "mountTiming", "stampComparison", "focus", "elementCallback",
    ].includes(id))
    toolbar.querySelector("b")!.textContent = showJS ? "Generated JS"
      : javascript ? "TSX" : focus && !full ? "TypeScript · effect" : "TypeScript"
    const snippet = focus ? body.slice(body.indexOf("const [request"), body.indexOf("// Only a settled")).trimEnd()
      : body.split(/\n\n\/\/ (?:Guide helper|Study helpers)\n/)[0]
    code.replaceChildren()
    pre.scrollTop = 0
    const lines = (showJS && javascript ? javascript : full ? fullCode(body) : snippet).split("\n")
    lines.forEach((line, i) => code.append(i ? "\n" : "", highlight(line)))
    if (showJS) pre.scrollTop = pre.scrollHeight
    compiledJS.textContent = showJS ? "Show TSX" : "Show JS"
    expand.hidden = showJS
    expand.textContent = full ? "Example only" : "Full code"
    expand.setAttribute("aria-pressed", String(full))
  }
  hint.textContent = tryIt
  if (id === "positionTrap") {
    const link = el("a", "", "Try keyed rows")
    link.href = "#compare-lists"
    hint.append(" ", link)
  }
  expand.onclick = () => { full = !full; drawCode() }
  compiledJS.onclick = () => { showJS = !showJS; drawCode() }
  reset.onclick = () => {
    stop?.()
    stop = render(stage, demos[id])
  }
  drawCode()
  return {
    panel,
    mount() { stop = render(stage, demos[id]) },
    dispose() { stop?.() },
  }
}

const reference = document.querySelector("#reference")!
for (const [group, names] of groups) {
  const options = el("optgroup")
  options.label = group
  menu.append(el("h4", "", group))
  for (const name of names) {
    const [id, definition, hint] = basics[name]
    const section = el("section")
    section.id = name
    const meta = el("div", "meta")
    const heading = el("h2")
    const link = el("a", "", name)
    link.href = "#" + name
    heading.append(link)
    const implementation = el("a", "implementation", "Source")
    implementation.href = "#source-" + name
    implementation.setAttribute("aria-label", "Source for " + name)
    meta.append(el("span", "num", String(index.size + 1).padStart(2, "0")), heading,
      el("span", "category", group), implementation)
    const demo = example(id, hint, name)
    section.append(meta, el("p", "why", definition), demo.panel)
    reference.append(section)
    demo.mount()
    const item = link.cloneNode(true) as HTMLAnchorElement
    menu.append(item)
    options.append(new Option(name, name))
    index.set(section, item)
  }
  jump.append(options)
}

const book = document.querySelector<HTMLElement>("#cookbook")!
const detail = document.querySelector<HTMLElement>("#recipe")!
const overview = el("a", "overview", "Cookbook")
overview.href = "#cookbook"
menu.append(overview)
jump.append(new Option("Cookbook", "cookbook"))
index.set(book, overview)

const results = document.querySelector<HTMLElement>(".recipes")!
const search = document.querySelector<HTMLInputElement>("#cookbook input")!
const matches = document.querySelector(".matches")!
const categories = cookbook.map(([category, entries]) => {
  const group = el("div", "recipe-group")
  group.append(el("h3", "", category))
  const cards = entries.map(([slug, id, title]) => {
    const link = el("a", "", title)
    link.href = "#" + slug
    group.append(link)
    // Full code adds a render wrapper to every demo. Search the recipe itself.
    const used = importsFor(source[id]).filter(key => key !== "render" || /\brender\(/.test(source[id]))
    const keywords = [category, title, slug, ...used].join(" ").toLowerCase()
    return { link, keywords }
  })
  results.append(group)
  return { group, cards }
})
function filterRecipes() {
  const terms = search.value.toLowerCase().trim().split(/\s+/)
  let count = 0
  for (const { group, cards } of categories) {
    const previous = count
    for (const { link, keywords } of cards) {
      link.hidden = !terms.every(term => keywords.includes(term))
      if (!link.hidden) count++
    }
    group.hidden = count === previous
  }
  matches.textContent = count ? count + (count === 1 ? " recipe" : " recipes") : "No matches. Try list, request or effect."
}
search.oninput = filterRecipes
filterRecipes()

jump.onchange = () => {
  location.hash = jump.value
  document.getElementById(jump.value)?.scrollIntoView()
}

let active: HTMLAnchorElement | undefined
function track() {
  if (reference.firstElementChild!.getBoundingClientRect().top > 115) {
    active?.removeAttribute("aria-current")
    active = undefined
    jump.value = ""
    return
  }
  let current = overview
  for (const [section, link] of index) {
    if (section.getBoundingClientRect().top > 115) break
    current = link
  }
  if (window.innerHeight + scrollY >= document.body.scrollHeight - 2) current = overview
  if (current === active) return
  active?.removeAttribute("aria-current")
  active = current
  current.setAttribute("aria-current", "location")
  jump.value = current.hash.slice(1)
  if (current.offsetTop < menu.scrollTop || current.offsetTop + current.offsetHeight > menu.scrollTop + menu.clientHeight)
    menu.scrollTop = current.offsetTop - menu.clientHeight / 2
}
let current: ReturnType<typeof example> | undefined
let selected: HTMLAnchorElement | undefined
function openExample() {
  current?.dispose()
  detail.replaceChildren()
  const requested = demosByHash.get(location.hash)
  const { slug, category, demo, title, hint } = requested ?? recipes[0]
  selected?.removeAttribute("aria-current")
  selected = results.querySelector<HTMLAnchorElement>(`a[href="#${slug}"]`)!
  selected.setAttribute("aria-current", "true")
  const heading = el("h3", "", title)
  heading.id = "recipe-title"
  const permalink = el("a", "recipe-link", title)
  permalink.href = "#" + slug
  heading.replaceChildren(permalink)
  current = example(demo, hint, title)
  detail.dataset.demo = demo
  detail.append(el("div", "kicker", category), heading)
  if (demo === "jsxCard") {
    const explanation = "Bun turns JSX into calls to compose, a small helper in docs/compose.ts. It calls Card with its props and child. The resulting view goes into an ordinary HTML slot."
    const note = el("div", "integration")
    const standard = el("a", "", "See ordinary HTML calls")
    standard.href = "#composition"
    note.append(el("b", "", "Guide only · outside the public API"), el("p", "", explanation), standard)
    detail.append(note)
  }
  detail.append(current.panel)
  current.mount()
  if (requested || location.hash === "#cookbook") {
    const rect = selected.getBoundingClientRect()
    const list = results.getBoundingClientRect()
    if (!selected.hidden && (rect.top < list.top || rect.bottom > list.bottom))
      results.scrollTop += rect.top - list.top - list.height / 2
    const top = book.getBoundingClientRect().top
    if (top > 115 || top < 0) book.scrollIntoView()
  }
  track()
}
window.addEventListener("hashchange", openExample)
showLibrary()
window.addEventListener("scroll", track, { passive: true })
window.addEventListener("resize", track)
document.getElementById(location.hash.slice(1))?.scrollIntoView()
openExample()
