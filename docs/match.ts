import { computed, html, type View } from "../src"

export function match<T extends { kind: string }>(
  read: () => T,
  cases: { [K in T["kind"]]: (current: () => Extract<T, { kind: K }>) => View },
) {
  const selected = computed(() => read().kind as T["kind"])
  return html`${() => {
    const kind = selected()
    const current = () => {
      const value = read()
      if (value.kind !== kind) throw Error("Inactive case " + kind)
      return value as Extract<T, { kind: typeof kind }>
    }
    return cases[kind](current)
  }}`
}
