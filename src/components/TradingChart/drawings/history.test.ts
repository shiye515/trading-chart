import { describe, expect, it } from 'vitest'
import {
  createDrawingHistory,
  MAX_DRAWING_HISTORY_ENTRIES,
  recordDrawingHistory,
  redoDrawingHistory,
  undoDrawingHistory,
  type DrawingHistorySnapshot,
} from './history.js'
import type { DrawingObject } from './types.js'

const drawing = (id: string): DrawingObject => ({
  id,
  type: 'fibonacciRetracement',
  anchors: [
    { time: 1_000, price: 100 },
    { time: 2_000, price: 80 },
  ],
  style: { color: '#123456', lineWidth: 1.5 },
  fibLevels: [
    { coefficient: 0.5, visible: true, label: 'Mid', color: '#aabbcc' },
  ],
  locked: false,
  hidden: false,
})

const state = (...objects: string[]): DrawingHistorySnapshot => ({
  objects: objects.map(drawing),
  selectedId: objects.at(-1) ?? null,
})

describe('drawing history', () => {
  it('leaves empty stacks unchanged', () => {
    const history = createDrawingHistory()
    expect(undoDrawingHistory(history, state()).snapshot).toBeNull()
    expect(redoDrawingHistory(history, state()).snapshot).toBeNull()
    expect(history).toEqual({ past: [], future: [] })
  })

  it('undoes and redoes cloned object snapshots', () => {
    const before = state('line-1')
    const after = state('line-1', 'fib-2')
    const history = recordDrawingHistory(createDrawingHistory(), before)
    const undone = undoDrawingHistory(history, after)

    expect(undone.snapshot).toEqual(before)
    expect(undone.snapshot).not.toBe(before)
    expect(undone.snapshot?.objects[0]).not.toBe(before.objects[0])
    expect(undone.history.past).toHaveLength(0)
    expect(undone.history.future).toEqual([after])

    const redone = redoDrawingHistory(undone.history, undone.snapshot!)
    expect(redone.snapshot).toEqual(after)
    expect(redone.history.future).toHaveLength(0)
    expect(redone.history.past).toEqual([undone.snapshot])
  })

  it('clears the Redo branch when a new change is recorded', () => {
    const first = state('line-1')
    const second = state('line-1', 'ray-2')
    const third = state('line-1', 'rectangle-3')
    const history = recordDrawingHistory(createDrawingHistory(), first)
    const undone = undoDrawingHistory(history, second)
    const branched = recordDrawingHistory(undone.history, third)

    expect(branched.past.at(-1)).toEqual(third)
    expect(branched.future).toEqual([])
  })

  it('retains only the newest 50 undo snapshots', () => {
    let history = createDrawingHistory()
    let current = state()
    for (let index = 1; index <= MAX_DRAWING_HISTORY_ENTRIES + 1; index++) {
      history = recordDrawingHistory(history, current)
      current = state(`drawing-${index}`)
    }

    expect(history.past).toHaveLength(MAX_DRAWING_HISTORY_ENTRIES)
    let remaining = history
    for (let index = MAX_DRAWING_HISTORY_ENTRIES; index > 0; index--) {
      const undone = undoDrawingHistory(remaining, current)
      expect(undone.snapshot?.objects[0]?.id).toBe(`drawing-${index}`)
      remaining = undone.history
      current = undone.snapshot ?? state()
    }
    expect(undoDrawingHistory(remaining, current).snapshot).toBeNull()
  })
})
