import { afterEach, describe, expect, it, vi } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import {
  drawingAnchorToPoint,
  pointerToDrawingAnchor,
  snapPriceToOHLC,
} from './coordinates.js'

const start = Date.UTC(2026, 0, 1)
const minute = 60_000
const bars = [0, 1, 4, 6].map((offset, i) => ({
  time: start + offset * minute,
  open: 20 + i * 10,
  high: 28 + i * 10,
  low: 15 + i * 10,
  close: 23 + i * 10,
  volume: 1,
}))
const viewport = { barSpacing: 40, rightOffset: 2 }
const geometry = computeGeometry(800, 600, 'left', 1)
const scale = createPriceScale({ min: 10, max: 100 }, 20, geometry.plotHeight)!
const at = (index: number) => geometry.width - (5 - index) * viewport.barSpacing

afterEach(() => vi.unstubAllGlobals())

describe('drawing coordinates', () => {
  it.each(['regular', 'percent', 'indexed100', 'log'] as const)(
    'round-trips raw price and irregular times in %s mode',
    (mode) => {
      for (const side of ['left', 'right'] as const) {
        const plot = computeGeometry(800, 600, side, 1)
        const x = plot.plotX + plot.plotWidth - 3.75 * viewport.barSpacing
        for (const inverted of [true, false]) {
          const axis = createPriceScale(
            { min: 10, max: 100 },
            20,
            plot.plotHeight,
            { ...DEFAULT_PRICE_SCALE, side, mode, inverted },
          )!
          const y = axis.toY(37)
          const anchor = pointerToDrawingAnchor(
            x,
            y,
            bars,
            viewport,
            plot,
            axis,
            'off',
          )!
          expect(anchor.time).toBe(start + 1.75 * minute)
          expect(anchor.price).toBeCloseTo(37)
          const point = drawingAnchorToPoint(
            anchor,
            bars,
            viewport,
            plot,
            axis,
          )!
          expect(point.x).toBeCloseTo(x)
          expect(point.y).toBeCloseTo(y)
        }
      }
    },
  )
  it('reprojects a UTC anchor after a change of interval, zoom and pan', () => {
    const anchor = { time: start + 2 * minute, price: 35 }
    const coarse = [bars[0], bars[2], bars[3]]
    const changed = { barSpacing: 10, rightOffset: 1 }
    expect(
      drawingAnchorToPoint(anchor, coarse, changed, geometry, scale),
    ).toEqual({ x: geometry.width - 25, y: scale.toY(35) })
    const offscreen = drawingAnchorToPoint(
      anchor,
      coarse,
      { ...changed, rightOffset: 100 },
      geometry,
      scale,
    )
    expect(offscreen?.x).toBeLessThan(geometry.plotX)
  })
  it('continues only the newest interval into blank space', () => {
    const anchor = pointerToDrawingAnchor(
      at(4.5),
      100,
      bars,
      viewport,
      geometry,
      scale,
      'off',
    )!
    expect(anchor.time).toBe(start + 9 * minute)
    expect(
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale)?.x,
    ).toBe(at(4.5))
    expect(
      pointerToDrawingAnchor(
        at(-0.1),
        100,
        bars,
        viewport,
        geometry,
        scale,
        'off',
      ),
    ).toBeNull()
    expect(
      drawingAnchorToPoint(
        { time: start - 1, price: 20 },
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
  })
  it('rejects empty history, invalid log prices, axes and indicator panes', () => {
    const log = createPriceScale(
      { min: 10, max: 100 },
      20,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )!
    expect(
      drawingAnchorToPoint(
        { time: start, price: 0 },
        bars,
        viewport,
        geometry,
        log,
      ),
    ).toBeNull()
    expect(
      drawingAnchorToPoint(
        { time: start, price: 10 },
        [],
        viewport,
        geometry,
        log,
      ),
    ).toBeNull()
    expect(
      pointerToDrawingAnchor(
        at(2),
        100,
        [],
        viewport,
        geometry,
        scale,
        'strong',
      ),
    ).toBeNull()
    for (const [x, y] of [
      [geometry.plotX - 1, 100],
      [geometry.width + 1, 100],
      [at(2), -1],
      [at(2), geometry.plotHeight + 1],
      [NaN, 100],
      [at(2), NaN],
    ]) {
      expect(
        pointerToDrawingAnchor(x, y, bars, viewport, geometry, scale, 'strong'),
      ).toBeNull()
    }
  })
  it('retains the first bar at fractional spacing', () => {
    const view = { barSpacing: 0.3, rightOffset: 1.2 }
    const single = [bars[0]]
    const point = drawingAnchorToPoint(
      { time: start, price: 20 },
      single,
      view,
      geometry,
      scale,
    )!
    expect(
      pointerToDrawingAnchor(
        point.x,
        point.y,
        single,
        view,
        geometry,
        scale,
        'off',
      )?.time,
    ).toBe(start)
  })
  it('maps one sample at its own time without guessing an interval', () => {
    const single = [bars[0]]
    const anchor = pointerToDrawingAnchor(
      at(3),
      100,
      single,
      viewport,
      geometry,
      scale,
      'off',
    )!
    expect(anchor.time).toBe(start)
    expect(
      drawingAnchorToPoint(anchor, single, viewport, geometry, scale)?.x,
    ).toBe(at(3))
    expect(
      pointerToDrawingAnchor(
        at(4),
        100,
        single,
        viewport,
        geometry,
        scale,
        'off',
      ),
    ).toBeNull()
    expect(
      drawingAnchorToPoint(
        { ...anchor, time: start + 1 },
        single,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
  })
})

describe('OHLC magnet', () => {
  it.each([1, 2, 3])(
    'keeps an eight CSS pixel tolerance at DPR %i',
    (ratio) => {
      vi.stubGlobal('devicePixelRatio', ratio)
      const high = bars[2].high
      const y = scale.toY(high)
      expect(snapPriceToOHLC(bars[2], y - 8, scale)).toBe(high)
      expect(snapPriceToOHLC(bars[2], y - 8.01, scale)).toBeNull()
      const pointer = (magnetMode: 'off' | 'weak' | 'strong', offset = 3) =>
        pointerToDrawingAnchor(
          at(1.75),
          y - offset,
          bars,
          viewport,
          geometry,
          scale,
          magnetMode,
        )!
      expect(pointer('weak')).toEqual({
        time: start + 3.25 * minute,
        price: high,
      })
      expect(pointer('off').price).toBeCloseTo(scale.fromY(y - 3))
      expect(pointer('weak', 8.01).price).toBeCloseTo(scale.fromY(y - 8.01))
      expect(pointer('strong', 40).price).toBe(high)
    },
  )
  it('chooses the nearest pixel on an inverted log scale', () => {
    const axis = createPriceScale({ min: 10, max: 100 }, 20, 100, {
      ...DEFAULT_PRICE_SCALE,
      mode: 'log',
      inverted: true,
    })!
    const bar = { ...bars[0], open: 10, low: 10, high: 100, close: 100 }
    expect(snapPriceToOHLC(bar, axis.toY(40), axis, 60)).toBe(100)
  })
})
