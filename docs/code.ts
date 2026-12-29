import * as api from "../src"

export function importsFor(body: string) {
  return Object.keys(api).filter(k => k === "render" || new RegExp("\\b" + k + "(?=[(<`])").test(body))
}

export function fullCode(body: string) {
  const used = importsFor(body)
  const path = "../src"
  if (/\bView\b/.test(body)) used.push("type View")
  const [example, helpers] = body.split("\n\n// Study helpers\n")
  const pragma = helpers?.includes("namespace compose") ? "/** @jsxRuntime classic */\n/** @jsx compose */\n" : ""
  return pragma + 'import { ' + used.sort().join(", ") + ' } from "' + path + '"\n' + "\n" +
    (helpers ? helpers + "\n\n" : "") +
    'const root = document.querySelector("main")!\nrender(root, () => {\n' +
    example.split("\n").map(line => "  " + line).join("\n") + "\n})"
}
