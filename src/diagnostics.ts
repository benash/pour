// Opt-in instrumentation. The commit and all signal flushes to count must
// finish synchronously. Inner measurements have their own trace window.
import { withTrace } from "./template"
export { withTrace }
export { dependencies, resetProfile, withProfiling, ReactiveCycleError } from "./framework"

export function measureBindings<T>(commit: () => T) {
  let checks = 0, writes = 0
  const result = withTrace((_, changed) => {
    checks++
    if (changed) writes++
  }, commit)
  return { result, checks, writes, skipped: checks - writes }
}
