import { branch, signal, withErrorHandler } from "./framework"
import { materialize, type View } from "./template"

// A fragment is emptied on insertion. The comments travel with its contents
// and delimit the branch even when it contains zero or several siblings.
function boundaryBranch(condition: () => boolean, yes: () => View, no?: () => View) {
  const fragment = document.createDocumentFragment()
  const start = document.createComment("boundary")
  const end = document.createComment("/boundary")
  fragment.append(start, end)

  branch(condition, selected => {
    while (start.nextSibling && start.nextSibling !== end) {
      start.nextSibling.remove()
    }
    const view = selected ? yes : no
    if (view) end.before(materialize(view()))
  })
  return fragment
}

export function boundary(view: () => View, fallback: (error: unknown, retry: () => void) => View) {
  const [failure, set] = signal<{ error: unknown } | null>(null, "Boundary failure")
  return boundaryBranch(() => failure() !== null,
    () => fallback(failure()!.error, () => set(null)),
    () => {
      let failed = false
      function fail(error: unknown) {
        if (!failed) { failed = true; set({error}) }
      }
      try {
        return withErrorHandler(fail, () => materialize(view()))
      } catch (error) {
        // The branch switch disposes even a partially constructed view.
        fail(error)
        return document.createComment("Failed view")
      }
    })
}
