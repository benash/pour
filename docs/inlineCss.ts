// Guide experiment. Only interpolate numbers into trusted CSS declarations.
export function inlineCss(parts: TemplateStringsArray, ...values: (() => number)[]) {
  return () => values.reduce((text, read, i) => {
    const value = read()
    if (!Number.isFinite(value)) throw Error("Expected a finite CSS number")
    return text + value + parts[i + 1]
  }, parts[0])
}
