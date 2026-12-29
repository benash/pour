import { classes, css, inline } from "../src/styles"
import { signal } from "../src/framework"
import { measureBindings } from "../src/diagnostics"
import { svg } from "../src/svg"
import { html } from "../src/template"
import { testView } from "../src/testing"

export async function checkStyles() {
  const [width, setWidth] = signal("25%")
  const base = inline({ width, height: "8px" })
  const taller = inline({ ...base, height: "16px" })
  if (Object.keys(taller).sort().join() !== "height,width" || taller.width !== width)
    throw Error("Spread should preserve getters and copy only style properties")
  let saved!: HTMLElement
  await testView(() => html`<div ${base}></div><span ${taller}></span>`, view => {
    saved = view.get("span")
    const original = view.get("div")
    if (original.style.height !== "8px" || saved.style.height !== "16px")
      throw Error("An override should leave the base unchanged")
    setWidth("75%")
    if (saved.style.width !== "75%" || original.style.width !== "75%")
      throw Error("Composed styles lost their shared reactive getter")
  })
  setWidth("100%")
  if (saved.style.width !== "75%") throw Error("Leaked composed style effect")

  const sheets = () => document.head.querySelectorAll("style").length
  const before = sheets()
  const [ink, change] = signal("red")
  const [override, pin] = signal<string | null>("blue")
  const paint = (color: () => string) => css`color: ${color};`
  await testView(() => html`
    <i ${inline({ color: override })} ${paint(ink)}></i>
    <b ${paint(() => "green")} ${inline({ color: override })}></b>`, view => {
    const color = (name: string) => getComputedStyle(view.get(name)).color
    if (sheets() !== before + 1) throw Error("Expected one shared stylesheet")
    change("purple")
    if (color("i") !== "rgb(0, 0, 255)" || color("b") !== color("i"))
      throw Error("Inline override depended on attachment order")
    pin(null)
    if (color("i") !== "rgb(128, 0, 128)" || color("b") !== "rgb(0, 128, 0)")
      throw Error("Expected the current rule for each instance")
  })
  if (sheets() !== before) throw Error("Leaked stylesheet")

  const [radius, resize] = signal<number | null>(2)
  let circle!: SVGCircleElement
  await testView(() => svg`<svg viewBox="0 0 12 12">
    <circle r=${radius} fill="teal" />
  </svg>`, view => {
    const node: Element = view.get("circle")
    if (!(node instanceof SVGCircleElement)) throw Error("Expected an SVG circle")
    circle = node
    const metrics = measureBindings(() => resize(3))
    if (circle.getAttribute("r") !== "3" || circle.ownerSVGElement?.getAttribute("viewBox") !== "0 0 12 12"
      || metrics.writes !== 1 || metrics.checks !== 1) throw Error("SVG binding or diagnostic failed")
    resize(null)
    if (circle.hasAttribute("r")) throw Error("SVG attribute was not removed")
  })
  resize(5)
  if (circle.hasAttribute("r")) throw Error("Leaked SVG effect")
  // Same literal, two parsing modes, and a replaceable SVG fragment.
  const [alternate, switchTag] = signal(false)
  const [offset, move] = signal(1)
  let clicks = 0
  const ref = { current: null as Element | null }
  function path(mode: typeof svg, delta: number) {
    return mode`<path ref=${ref} @click=${() => { clicks += delta }} />`
  }
  let old!: Element
  await testView(() => html`<svg>
    ${() => path(alternate() ? html : svg, offset())}
    ${svg`<circle r=${radius}/><rect width=${offset} />`}
  </svg>`, view => {
    const original = view.get("path") as Element
    if (!(original instanceof SVGPathElement) || original !== ref.current) throw Error("Wrong SVG namespace")
    const circle = view.get("circle")
    const stats = measureBindings(() => resize(6))
    if (circle.getAttribute("r") !== "6" || stats.writes !== 1 || stats.checks !== 1) throw Error("Tag tracing")
    resize(null)
    if (circle.hasAttribute("r")) throw Error("Tag null removal")
    move(2)
    if (view.get("path") !== ref.current || original !== ref.current) throw Error("Lost SVG identity")
    view.fire("path", new Event("click"))
    if (clicks !== 2) throw Error("Stale SVG listener")
    switchTag(true)
    if (!ref.current || ref.current instanceof SVGElement) throw Error("Shared HTML and SVG cache")
    switchTag(false)
    old = view.get("path")
    if (!(old instanceof SVGPathElement) || old === original) throw Error("Lost SVG parser")
  })
  old.dispatchEvent(new Event("click"))
  if (ref.current || clicks !== 2) throw Error("Leaked tag reference or handler")

  const [wide, set] = signal(false)
  const [color, tint] = signal("red")
  let reads = 0
  let box!: HTMLElement
  await testView(() => html`
    <div ${inline({ "--ink": color })}>
      <b class=${classes("badge", { wide })}
         ${inline({
           color: "var(--ink)",
           maxWidth: () => wide() ? null : "120px",
           backgroundColor: () => { reads++; return color() },
         })}>Tea</b>
    </div>`, view => {
    box = view.get("b")
    if (box.className !== "badge") throw Error("Missing base class")
    box.style.padding = "4px"
    set(true)
    if (!box.classList.contains("wide") || box.style.maxWidth || box.style.padding !== "4px" || reads !== 1)
      throw Error("Unrelated style changed")
    tint("blue")
    if (getComputedStyle(box).color !== "rgb(0, 0, 255)") throw Error("Missing inherited token")
  })
  tint("red")
  if (box.style.backgroundColor !== "blue" || reads !== 2) throw Error("Leaked style effect")
}
