export type TocItem = {
  readonly id: string
  readonly title: string
  readonly depth?: 1 | 2
}

export type RailBox = {
  readonly top: number
  readonly bottom: number
  readonly depth: 1 | 2
}

const RAIL_X: Readonly<Record<1 | 2, number>> = { 1: 1.5, 2: 13.5 }

/** Fumadocs Clerk-style stepped SVG path with 45-degree depth connectors. */
export function buildSteppedPath(
  boxes: ReadonlyArray<RailBox>,
): { readonly width: number; readonly d: string } | undefined {
  if (boxes.length === 0) return undefined
  const segments: Array<string> = []
  let maxX = 4

  for (const box of boxes) {
    const x = RAIL_X[box.depth]
    maxX = Math.max(maxX, x + 3)
    segments.push(
      `${segments.length === 0 ? 'M' : 'L'}${String(x)} ${String(box.top)}L${String(x)} ${String(box.bottom)}`,
    )
  }

  return { width: maxX, d: segments.join('') }
}
