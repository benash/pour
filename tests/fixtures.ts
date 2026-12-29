import { ReactiveCycleError } from "../src/diagnostics"
import { computed, signal, effect } from "../src"

export function wholeMap() {
  const [cups, set] = signal(new Map<number, number>())
  const count = (id: number) => cups().get(id) ?? 0
  function add(id: number) {
    set(new Map(cups()).set(id, count(id) + 1))
  }
  return { count, add }
}

export function perTable() {
  const cell = () => signal(0)
  const tables = new Map<number, ReturnType<typeof cell>>()
  function lookup(id: number) {
    if (!tables.has(id)) tables.set(id, cell())
    return tables.get(id)!
  }
  const count = (id: number) => lookup(id)[0]()
  function add(id: number) {
    const [read, set] = lookup(id)
    set(read() + 1)
  }
  return { count, add }
}

export function menuSearch(load: (abort: AbortSignal, query: string) => Promise<string>) {
  const [request, send] = signal({ query: "", wait: false })
  const [result, show] = signal("Idle")

  effect(() => {
    const { query, wait } = request()
    if (!query) return show("Idle")
    const controller = new AbortController()
    const abort = controller.signal

    async function run() {
      show("Searching " + query)
      try {
        const value = await load(abort, query)
        if (!abort.aborted) show(value)
      } catch {
        if (!abort.aborted) show("Try again")
      }
    }

    let timer: ReturnType<typeof setTimeout> | undefined
    if (wait) {
      show("Waiting")
      timer = setTimeout(run, 300)
    } else void run()
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  })
  return {
    type: (q: string) => send({ query: q.trim(), wait: true }),
    pick: (q: string) => send({ query: q.trim(), wait: false }),
    result,
  }
}

export function withReactiveCycleError() {
  const bill: () => number = computed(() => bill(), "Bill")
  try { return bill() }
  catch (error) {
    if (error instanceof ReactiveCycleError) return error.path.join(" → ")
    throw error
  }
}

export function withoutReactiveCycleError() {
  const bill: () => number = computed(() => bill(), "Bill")
  try { return bill() }
  catch (error) { return String(error) }
}
