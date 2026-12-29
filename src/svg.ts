import { Template, bindAttribute, type Syntax, type Slot } from "./template"

const syntax: Syntax = {
  cache: new WeakMap(),
  parse(template, parts) {
    // Parse even a lone path in SVG context. Never splice values into markup.
    const markup = parts.reduce((text, part, i) =>
      text + "{{slot" + (i - 1) + "}}" + (part.startsWith("/>") ? " " : "") + part)
    template.innerHTML = "<svg>" + markup + "</svg>"
    const wrapper = template.content.firstElementChild!
    if (template.content.childNodes.length !== 1 ||
        [...wrapper.querySelectorAll("*")].some(node => !(node instanceof SVGElement)))
      throw Error("Expected SVG markup")
    wrapper.replaceWith(...wrapper.childNodes)
  },
  attribute(el, name, value, report) {
    if (!/^(class|style|role|id|aria-[\w-]+|data-[\w-]+|fill|stroke|stroke-width|opacity|transform)$/.test(name)
        && !geometry[el.localName]?.test(name))
      throw Error("Unsupported SVG binding " + el.localName + "." + name)
    bindAttribute(el, name, value, report)
  },
}

const geometry: Record<string, RegExp> = {
  svg: /^(viewBox|preserveAspectRatio|width|height)$/,
  circle: /^(cx|cy|r)$/,
  rect: /^(x|y|width|height|rx|ry)$/,
  line: /^(x1|x2|y1|y2)$/,
  path: /^d$/,
  polyline: /^points$/,
}

export function svg(parts: TemplateStringsArray, ...values: Slot[]) {
  return new Template(syntax, parts, values)
}
