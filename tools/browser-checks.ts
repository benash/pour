import { bind, html, onCleanup, signal } from "../src"
import { checkStyles } from "../tests/styleChecks"
import { checkRegions } from "../tests/regionChecks"
import { recordEffect, testView } from "../src/testing"
import { reviewOrder } from "../docs/demos"

const [text, edit] = signal("")
const log = recordEffect(text)
let stopped = false
try {
  await testView(() => {
    onCleanup(() => { stopped = true })
    return html`
      <input ${bind(text, edit)}>
      <button @click=${() => edit(text().toUpperCase())}>Capitalize</button>
      <p>${text}</p>`
  }, async view => {
    view.input("input", "chai")
    view.click("button")
    await view.tick()
    if (view.get("p").textContent !== "CHAI") throw Error("Wrong output")
  })
  if (!stopped) throw Error("Missing cleanup")
  if (log.values.join("/") !== "/chai/CHAI") throw Error("Unexpected effects")
  await testView(reviewOrder, view => {
    const submit = view.get("button") as HTMLButtonElement
    view.input("input", "Rio")
    submit.click()
    if (submit.textContent !== "Confirm") throw Error("Pickup review failed")
    view.input("input[type=checkbox]", true)
    if (!submit.disabled) throw Error("Missing delivery address accepted")
    const address = "label:nth-of-type(3) input"
    view.input(address, "22 Vine")
    submit.click()
    view.input(address, "24 Vine")
    submit.click()
    if (view.get("aside").textContent !== "No orders yet") throw Error("Confirmed an unreviewed edit")
    submit.click()
    if (!submit.disabled || view.get("aside").textContent !== "Saved for Rio · 24 Vine")
      throw Error("Confirmation failed to save and reset")
    view.input("input", "Ana")
    view.click("button[type=button]")
    if (!submit.disabled || view.get("aside").textContent !== "Saved for Rio · 24 Vine")
      throw Error("Reset changed the saved order")
  })
  await checkRegions()
  await checkStyles()
  document.body.textContent = "Passed · forms, rendering, cleanup, effects, boundaries, tables, reactive HTML and styles"
} catch (error) {
  document.body.textContent = "Failed · " + String(error)
  throw error
} finally {
  log.stop()
}
