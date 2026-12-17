import { describe, expect, it } from 'vitest'
import {
  clampViewport,
  fitLastBars,
  fitViewport,
  findOrderViolation,
  panViewport,
  viewportAfterUpdate,
  viewportForTimeRange,
  visibleTimeRange,
  zoomViewport,
  type Bar,
  type ViewportBounds,
} from './model.js'
import { indexAtX, visibleIndexRange } from './scale.js'

const bounds: ViewportBounds = {
  plotWidth: 800,
  minBarSpacing: 1,
  maxBarSpacing: 100,
  rightMarginRatio: 0.08,
}

describe('clampViewport', () => {
  it('clamps bar spacing to the bounds', () => {
    expect(
      clampViewport({ barSpacing: 0.1, rightOffset: 5 }, bounds).barSpacing,
    ).toBe(1)
    expect(
      clampViewport({ barSpacing: 500, rightOffset: 5 }, bounds).barSpacing,
    ).toBe(100)
  })

  it('never lets the last bar pass the right edge', () => {
    expect(
      clampViewport({ barSpacing: 10, rightOffset: -3 }, bounds).rightOffset,
    ).toBe(0)
  })

  it('never lets the last bar travel past the plot centre', () => {
    const clamped = clampViewport({ barSpacing: 10, rightOffset: 1000 }, bounds)
    expect(clamped.rightOffset).toBe((800 / 10) * 0.5)
  })
})

describe('fitViewport', () => {
  it('spreads many bars across the plot minus the right margin', () => {
    const fit = fitViewport(100, bounds)
    expect(fit.barSpacing).toBeCloseTo((800 * 0.92) / 100, 10)
    expect(fit.rightOffset).toBeCloseTo((800 * 0.08) / fit.barSpacing, 10)
  })

  it('clamps to the maximum spacing for very few bars', () => {
    const fit = fitViewport(3, bounds)
    expect(fit.barSpacing).toBe(100)
  })

  it('clamps to the minimum spacing for very many bars', () => {
    const fit = fitViewport(100_000, bounds)
    expect(fit.barSpacing).toBe(1)
    expect(fit.rightOffset).toBeCloseTo(800 * 0.08, 10)
  })
})

describe('panViewport', () => {
  it('dragging left reveals later bars', () => {
    const panned = panViewport({ barSpacing: 10, rightOffset: 5 }, -50)
    expect(panned.rightOffset).toBe(10)
  })

  it('dragging right reveals earlier bars', () => {
    const panned = panViewport({ barSpacing: 10, rightOffset: 5 }, 50)
    expect(panned.rightOffset).toBe(0)
  })
})

describe('zoomViewport', () => {
  it('keeps the content under the anchor fixed on screen', () => {
    const before = { barSpacing: 10, rightOffset: 10 }
    const after = zoomViewport(before, 400, 0.5, bounds)
    // Bar index under the anchor (lastIndex = 0): rightOffset - x/spacing.
    const indexBefore = before.rightOffset - 400 / before.barSpacing
    const indexAfter = after.rightOffset - 400 / after.barSpacing
    expect(indexAfter).toBeCloseTo(indexBefore, 10)
  })

  it('clamps the zoomed spacing and offset', () => {
    const after = zoomViewport({ barSpacing: 10, rightOffset: 0 }, 0, 4, bounds)
    expect(after.barSpacing).toBe(40)
    expect(after.rightOffset).toBe(0)
  })
})

describe('findOrderViolation', () => {
  const bar = (time: number) => ({
    time,
    open: 1,
    high: 1,
    low: 1,
    close: 1,
    volume: 1,
  })

  it('returns -1 for strictly ascending times', () => {
    expect(findOrderViolation([bar(1), bar(2), bar(3)])).toBe(-1)
  })

  it('flags duplicate and descending times', () => {
    expect(findOrderViolation([bar(1), bar(1)])).toBe(1)
    expect(findOrderViolation([bar(1), bar(3), bar(2)])).toBe(2)
  })
})

const HOUR = 3_600_000
const END = Date.UTC(2026, 11, 11, 20)
const series = (count: number): Bar[] =>
  Array.from({ length: count }, (_, i) => ({
    time: END - (count - 1 - i) * HOUR,
    open: 100,
    high: 101,
    low: 99,
    close: 100,
    volume: 1,
  }))

describe('fitLastBars', () => {
  it('shows exactly the last 650 bars', () => {
    const bars = series(1000)
    const viewport = fitLastBars(650, { ...bounds, barCount: bars.length })
    expect(viewport.barSpacing).toBeCloseTo((800 * 0.92) / 650, 10)
    const visible = visibleIndexRange(bars.length, viewport, bounds.plotWidth)
    expect(visible.last).toBe(999)
    expect(visible.first).toBe(350)
  })

  it('shows every bar when the series is shorter', () => {
    const viewport = fitLastBars(650, { ...bounds, barCount: 3 })
    const visible = visibleIndexRange(3, viewport, bounds.plotWidth)
    expect(visible).toEqual({ first: 0, last: 2 })
  })
})

describe('viewportAfterUpdate', () => {
  it('pins the same dates even if both ends grow at once', () => {
    const all = series(1000)
    const before = all.slice(10, -2)
    const history = { barSpacing: 3, rightOffset: -80 }
    const after = viewportAfterUpdate(history, before, all)
    expect(visibleTimeRange(all, after, 800)).toEqual(
      visibleTimeRange(before, history, 800),
    )
    expect(viewportAfterUpdate(history, before, all.slice(0, -2))).toBe(history)
  })

  it('follows the latest candle when it was visible', () => {
    const all = series(100)
    const latest = { barSpacing: 10, rightOffset: 4 }
    expect(viewportAfterUpdate(latest, all.slice(0, -1), all)).toBe(latest)
  })
})

describe('visibleTimeRange', () => {
  const bars = series(1000)

  it('reports the time under both plot edges', () => {
    const viewport = { barSpacing: 4, rightOffset: 10 }
    const range = visibleTimeRange(bars, viewport, 800)
    expect(range).not.toBeNull()
    // The last bar sits 40px before the right edge: ten bars of margin, and
    // 200 bars fit into the plot.
    expect(range?.to).toBe(END + 10 * HOUR)
    expect(range?.from).toBe(END - 190 * HOUR)
  })

  it('extrapolates before the first bar', () => {
    // The whole series lies right of the plot: the left edge is six bars
    // before the first one.
    const viewport = { barSpacing: 4, rightOffset: -805 }
    const range = visibleTimeRange(bars, viewport, 800)
    expect(range?.from).toBe(bars[0].time - 6 * HOUR)
  })

  it('returns null without data or width', () => {
    expect(
      visibleTimeRange([], { barSpacing: 4, rightOffset: 0 }, 800),
    ).toBeNull()
    expect(
      visibleTimeRange(bars, { barSpacing: 4, rightOffset: 0 }, 0),
    ).toBeNull()
  })

  it('agrees with indexAtX', () => {
    const viewport = { barSpacing: 2.5, rightOffset: 3.5 }
    const range = visibleTimeRange(bars, viewport, 800)
    const indexAt = (x: number) => indexAtX(x, bars.length - 1, viewport, 800)
    expect(indexAt(0)).toBeCloseTo(999 + 3.5 - 800 / 2.5, 10)
    expect(range?.from).toBe(END - (999 - indexAt(0)) * HOUR)
  })
})

describe('viewportForTimeRange', () => {
  const bars = series(1000)

  it('preserves both historical edges across interval changes', () => {
    const limits = { ...bounds, barCount: bars.length }
    const before = clampViewport(
      panViewport({ barSpacing: 8, rightOffset: 10 }, 1600),
      limits,
    )
    const range = visibleTimeRange(bars, before, 800)
    expect(range).toEqual({ from: END - 290 * HOUR, to: END - 190 * HOUR })
    if (!range) throw new Error('Missing range')
    const fine = series(4000).map((bar) => ({
      ...bar,
      time: END + (bar.time - END) / 4,
    }))
    const restored = viewportForTimeRange(fine, range.from, range.to, bounds)
    expect(restored && visibleTimeRange(fine, restored, 800)).toEqual(range)
  })

  it('restores a viewport from the time range it showed', () => {
    const before = { barSpacing: 3, rightOffset: 4 }
    const range = visibleTimeRange(bars, before, 800)
    expect(range).not.toBeNull()
    const restored = viewportForTimeRange(
      bars,
      range?.from ?? 0,
      range?.to ?? 0,
      bounds,
    )
    expect(restored).not.toBeNull()
    expect(restored?.barSpacing).toBeCloseTo(3, 10)
    expect(restored?.rightOffset).toBeCloseTo(4, 10)
    const visible = restored && visibleIndexRange(bars.length, restored, 800)
    expect(visible).toEqual(visibleIndexRange(bars.length, before, 800))
  })

  it('maps a time window onto another series', () => {
    // A window of 240 hours starting 1000 hours before the end.
    expect(
      viewportForTimeRange(bars, END - 1240 * HOUR, END - 1000 * HOUR, bounds),
    ).toBeNull() // the series only reaches back 999 hours
    const recent = viewportForTimeRange(bars, END - 500 * HOUR, END, bounds)
    expect(recent?.barSpacing).toBeCloseTo(800 / 500, 10)
    expect(recent?.rightOffset).toBe(0)
    // The same window on 15 minute bars holds four times as many bars.
    const fine = series(4000).map((bar, i) => ({
      ...bar,
      time: END - (3999 - i) * (HOUR / 4),
    }))
    const dense = viewportForTimeRange(fine, END - 500 * HOUR, END, {
      ...bounds,
      minBarSpacing: 0.2,
    })
    expect(dense?.barSpacing).toBeCloseTo(800 / 2000, 10)
  })

  it('returns null when the bars do not reach back', () => {
    expect(
      viewportForTimeRange(bars, END - 5000 * HOUR, END, bounds),
    ).toBeNull()
  })

  it('returns null for an empty window or no data', () => {
    expect(
      viewportForTimeRange(bars, END - HOUR, END - HOUR, bounds),
    ).toBeNull()
    expect(viewportForTimeRange([], END - HOUR, END, bounds)).toBeNull()
    expect(viewportForTimeRange([bars[0]], END - HOUR, END, bounds)).toBeNull()
  })

  it('clamps the spacing to the bounds', () => {
    const wide = viewportForTimeRange(bars, END - 3 * HOUR, END, bounds)
    expect(wide?.barSpacing).toBe(100)
    const narrow = viewportForTimeRange(bars, END - 998 * HOUR, END, {
      ...bounds,
      minBarSpacing: 2,
    })
    expect(narrow?.barSpacing).toBe(2)
  })

  it('keeps a right margin when the window ends after the last bar', () => {
    const ahead = viewportForTimeRange(
      bars,
      END - 100 * HOUR,
      END + 8 * HOUR,
      bounds,
    )
    expect(ahead?.barSpacing).toBeCloseTo(800 / 108, 10)
    expect(ahead?.rightOffset).toBeCloseTo(8, 10)
  })
})
