import { onCleanup, type View } from "../src"

// Guide experiment only. Register cleanup only after setup succeeds.
export function returning(setup: () => { view: View, cleanup: () => void }) {
  return () => {
    const { view, cleanup } = setup()
    onCleanup(cleanup)
    return view
  }
}
