import { materialize, type View } from "./template"
import { keyed, onCleanup } from "./framework"

// Mark both ends so a row can contain several siblings or a nested dynamic view.
function row(content: Node) {
  const start = document.createComment("row")
  const end = document.createComment("/row")
  const fragment = document.createDocumentFragment()
  fragment.append(start, content, end)
  onCleanup(() => {
    const range = document.createRange()
    range.setStartBefore(start)
    range.setEndAfter(end)
    range.deleteContents()
  })
  return { start, end }
}

function placeBefore(before: Comment, { start, end }: ReturnType<typeof row>) {
  const parent = before.parentNode!
  if (parent === start.parentNode && parent.moveBefore) {
    // Moving a live node this way preserves browser state such as focus.
    let node: ChildNode = start
    while (true) {
      const next: ChildNode | null = node.nextSibling
      parent.moveBefore(node, before)
      if (node === end) break
      node = next!
    }
  } else {
    const range = document.createRange()
    range.setStartBefore(start)
    range.setEndAfter(end)
    // An older browser may blur a field when its row is detached.
    const focused = document.activeElement
    const restore = focused instanceof HTMLElement && range.intersectsNode(focused)
    parent.insertBefore(range.extractContents(), before)
    if (restore && focused !== document.activeElement) focused.focus({ preventScroll: true })
  }
}

// Find a longest increasing subsequence of old positions in the new order.
// Those rows can stay put. Each other surviving range moves exactly once.
export function stationary<T>(previous: readonly T[], next: readonly T[]) {
  const positions = new Map(previous.map((row, i) => [row, i]))
  const tails: number[] = []
  const chain: number[] = []
  next.forEach((item, i) => {
    const position = positions.get(item)
    if (position === undefined) return
    let lo = 0, hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (positions.get(next[tails[mid]])! < position) lo = mid + 1
      else hi = mid
    }
    chain[i] = lo ? tails[lo - 1] : -1
    tails[lo] = i
  })
  const keep = new Set<T>()
  for (let i = tails.at(-1) ?? -1; i >= 0; i = chain[i]) keep.add(next[i])
  return keep
}

export function each<T>(
  items: () => readonly T[],
  key: (item: T, index: number) => string | number,
  view: (item: () => T, index: () => number) => View,
  reportMoves?: (moves: number) => void,
) {
  const fragment = document.createDocumentFragment()
  const anchor = document.createComment("each")
  fragment.append(anchor)
  let previous: ReturnType<typeof row>[] = []
  keyed(items, key, (read, index) => row(materialize(view(read, index))), rows => {
    if (previous.length === rows.length && rows.every((entry, i) => entry === previous[i])) return
    const keep = stationary(previous, rows)
    let cursor = anchor, moves = 0
    for (let i = rows.length - 1; i >= 0; i--) {
      const entry = rows[i]
      if (!keep.has(entry)) {
        if (entry.start.parentNode === anchor.parentNode) moves++
        placeBefore(cursor, entry)
      }
      cursor = entry.start
    }
    previous = rows
    reportMoves?.(moves)
  })
  return fragment
}
