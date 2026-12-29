import { computed, effect, signal } from "../src"

// For replaceable reads only. A null key cancels the current request.
export function latestRequest<K, T>(
  source: () => K | null,
  load: (key: K, abort: AbortSignal) => Promise<T>,
  delayMs = 0,
) {
  type State = { status: "idle" } | { status: "loading" }
    | { status: "ready", data: T } | { status: "failed", error: unknown }
  const key = computed(source)
  const [state, setState] = signal<State>({ status: "idle" })
  const [attempt, setAttempt] = signal(0)

  effect(() => {
    const current = key()
    if (current === null) return setState({ status: "idle" })
    attempt()
    const controller = new AbortController()
    const abort = controller.signal
    setState({ status: "loading" })
    // Run outside tracking so only the key and retry trigger a request.
    const timer = setTimeout(async () => {
      let result: State
      try { result = { status: "ready", data: await load(current, abort) } }
      catch (error) { result = { status: "failed", error } }
      // A loader can ignore abort and still resolve or reject.
      if (!abort.aborted) setState(result)
    }, delayMs)
    return () => { clearTimeout(timer); controller.abort() }
  })

  return { state, retry: () => setAttempt.update(n => n + 1) }
}
