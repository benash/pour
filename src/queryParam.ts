import { signal, onCleanup } from "./framework"

// One typed URL parameter per view. Leave other parameters and anchors alone.
export function queryParam<const T extends string>(
  key: string, choices: readonly [T, ...T[]], anchor?: string,
) {
  const browser = window
  function parse() {
    const value = new URL(browser.location.href).searchParams.get(key)
    return choices.find(choice => choice === value) ?? choices[0]
  }
  const [current, set] = signal(parse(), "Query parameter " + key)
  const sync = () => set(parse())
  onCleanup(() => browser.removeEventListener("popstate", sync))
  browser.addEventListener("popstate", sync)

  function urlFor(value: T) {
    if (!choices.includes(value)) throw Error("Unknown query parameter value " + value)
    const url = new URL(browser.location.href)
    if (value === choices[0]) url.searchParams.delete(key)
    else url.searchParams.set(key, value)
    if (anchor) url.hash = anchor
    return url
  }
  function go(value: T, replace = false) {
    const url = urlFor(value)
    if (url.href !== browser.location.href) {
      const history = browser.history
      if (replace) history.replaceState(history.state, "", url)
      else history.pushState(history.state, "", url)
    }
    sync()
  }
  return { current, go, urlFor }
}
