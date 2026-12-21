import { describe, expect, it } from 'vitest'
import {
  adjustGridSplitByKeyboard,
  clampGridSplit,
  gridSplitFromPointer,
} from './gridResize.js'

describe('chart-grid split geometry', () => {
  it('clamps split ratios and recovers from non-finite input', () => {
    expect(clampGridSplit(0.1)).toBe(0.2)
    expect(clampGridSplit(0.8)).toBe(0.8)
    expect(clampGridSplit(0.9)).toBe(0.8)
    expect(clampGridSplit(Number.NaN)).toBe(0.5)
  })

  it('maps vertical and horizontal pointer positions to the same split ratio', () => {
    expect(gridSplitFromPointer(300, 0, 600)).toBeCloseTo(0.5)
    expect(gridSplitFromPointer(50, 0, 600)).toBe(0.2)
    expect(gridSplitFromPointer(550, 0, 600)).toBe(0.8)
    expect(gridSplitFromPointer(400, 100, 600)).toBeCloseTo(0.5)
    expect(gridSplitFromPointer(10, 0, 16)).toBeNull()
  })

  it('moves the divider by five percentage points for arrow keys', () => {
    expect(adjustGridSplitByKeyboard(0.5, -1)).toBeCloseTo(0.45)
    expect(adjustGridSplitByKeyboard(0.5, 1)).toBeCloseTo(0.55)
    expect(adjustGridSplitByKeyboard(0.8, 1)).toBe(0.8)
    expect(adjustGridSplitByKeyboard(0.2, -1)).toBe(0.2)
  })
})
