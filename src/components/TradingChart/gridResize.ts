export const GRID_SPLIT_MIN = 0.2
export const GRID_SPLIT_MAX = 0.8
export const GRID_SEPARATOR_SIZE = 8
export const GRID_PANE_PADDING = 4
export const GRID_KEYBOARD_STEP = 0.05

export function clampGridSplit(value: number): number {
  if (!Number.isFinite(value)) return 0.5
  return Math.max(GRID_SPLIT_MIN, Math.min(GRID_SPLIT_MAX, value))
}

/** Map a pointer coordinate to a split ratio, accounting for the gutter. */
export function gridSplitFromPointer(
  coordinate: number,
  boundsStart: number,
  boundsSize: number,
): number | null {
  const panelArea = boundsSize - GRID_PANE_PADDING * 2 - GRID_SEPARATOR_SIZE
  if (!(panelArea > 0)) return null
  const panelCoordinate =
    coordinate - boundsStart - GRID_PANE_PADDING - GRID_SEPARATOR_SIZE / 2
  return clampGridSplit(panelCoordinate / panelArea)
}

export function adjustGridSplitByKeyboard(
  current: number,
  direction: -1 | 1,
): number {
  return clampGridSplit(current + direction * GRID_KEYBOARD_STEP)
}
