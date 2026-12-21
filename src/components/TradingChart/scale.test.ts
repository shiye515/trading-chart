import { describe, expect, it } from 'vitest'
import type { Bar, ViewportState } from './model.js'
import {
  barCentreX,
  createPriceScale,
  DEFAULT_PRICE_SCALE,
  dragPriceRange,
  isPriceRangeCompatible,
  indexAtX,
  priceRangeOf,
  priceToY,
  visibleIndexRange,
  volumeMaxOf,
  volumeToY,
  yToPrice,
} from './scale.js'

const range = { min: 0, max: 100 }
const margins = { top: 0.1, bottom: 0.08 }

describe('priceRangeOf', () => {
  it('spans the lowest low to the highest high', () => {
    const bars = [
      { time: 0, open: 5, high: 6, low: 4, close: 5, volume: 0 },
      { time: 1, open: 10, high: 12, low: 9, close: 11, volume: 0 },
    ] satisfies Bar[]
    expect(priceRangeOf(bars)).toEqual({ min: 4, max: 12 })
  })

  it('returns null without bars', () => {
    expect(priceRangeOf([])).toBeNull()
  })
})

describe('priceToY / yToPrice', () => {
  it('maps the range onto the padded plot height', () => {
    expect(priceToY(100, range, 100, margins.top, margins.bottom)).toBeCloseTo(
      10,
      10,
    )
    expect(priceToY(0, range, 100, margins.top, margins.bottom)).toBeCloseTo(
      92,
      10,
    )
    expect(priceToY(50, range, 100, margins.top, margins.bottom)).toBeCloseTo(
      51,
      10,
    )
  })

  it('round-trips through yToPrice', () => {
    const y = priceToY(37, range, 300, margins.top, margins.bottom)
    expect(yToPrice(y, range, 300, margins.top, margins.bottom)).toBeCloseTo(
      37,
      10,
    )
  })
})

describe('price scales', () => {
  const prices = { min: 10, max: 1000 }
  it.each(['regular', 'percent', 'indexed100', 'log'] as const)(
    'round trips %s in both directions',
    (mode) => {
      for (const inverted of [true, false]) {
        const scale = createPriceScale(prices, 80, 100, {
          ...DEFAULT_PRICE_SCALE,
          mode,
          inverted,
        })!
        expect(scale.toY(10)).toBeCloseTo(inverted ? 10 : 92)
        expect(scale.toY(1000)).toBeCloseTo(inverted ? 92 : 10)
        expect(scale.fromY(scale.toY(100))).toBeCloseTo(100)
        expect(scale.labelValue(100)).toBe(
          mode === 'percent' ? 25 : mode === 'indexed100' ? 125 : 100,
        )
        if (mode === 'log') expect(scale.toY(100)).toBeCloseTo(51)
      }
    },
  )
  it('rebases relative labels without moving frozen prices', () => {
    const state = {
      ...DEFAULT_PRICE_SCALE,
      mode: 'percent',
      manualRange: prices,
    } as const
    const old = createPriceScale(prices, 80, 100, state)!
    const current = createPriceScale({ min: 100, max: 200 }, 100, 100, state)!
    expect(current.range).toEqual(prices)
    expect(current.labelValue(100)).toBe(0)
    expect(current.toY(100)).toBeCloseTo(old.toY(100))
  })
  it('falls back to regular auto on invalid data and centers a flat series', () => {
    expect(createPriceScale(null, 0, 100)).toBeNull()
    for (const mode of ['percent', 'indexed100', 'log'] as const) {
      const scale = createPriceScale({ min: 0, max: 0 }, 0, 100, {
        ...DEFAULT_PRICE_SCALE,
        mode,
        manualRange: prices,
      })!
      expect(scale).toMatchObject({
        mode: 'regular',
        canLog: false,
        canRelative: false,
      })
      expect(scale.toY(0)).toBeCloseTo(51)
    }
    const flat = createPriceScale({ min: 0.1, max: 0.1 }, 0.1, 100, {
      ...DEFAULT_PRICE_SCALE,
      mode: 'log',
    })!
    expect(flat.toY(0.1)).toBeCloseTo(51)
    expect(createPriceScale({ min: -10, max: 1 }, 1, 100)).toMatchObject({
      canLog: false,
      canRelative: true,
    })
  })
  it('scales exponentially about the initial midpoint and rejects invalid drag spans', () => {
    const dy = Math.log(2) * 100
    expect(dragPriceRange(range, 'regular', -dy, 100)).toEqual({
      min: 25,
      max: 75,
    })
    expect(dragPriceRange(range, 'percent', dy, 100)).toEqual({
      min: -50,
      max: 150,
    })
    expect(dragPriceRange(prices, 'log', dy, 100)).toEqual({
      min: 1,
      max: 10000,
    })
    expect(dragPriceRange(prices, 'log', 1e9, 100)).toEqual(prices)
    expect(dragPriceRange(prices, 'log', NaN, 100)).toEqual(prices)
    expect(dragPriceRange(prices, 'regular', 10, 0)).toEqual(prices)
  })

  it('rejects malformed price ranges and non-positive log ranges', () => {
    expect(isPriceRangeCompatible({ min: 10, max: 20 }, 'regular')).toBe(true)
    expect(isPriceRangeCompatible({ min: 10, max: 20 }, 'log')).toBe(true)
    expect(isPriceRangeCompatible({ min: -10, max: 20 }, 'regular')).toBe(true)
    expect(isPriceRangeCompatible({ min: -10, max: 20 }, 'log')).toBe(false)
    expect(isPriceRangeCompatible({ min: 10, max: 10 }, 'regular')).toBe(false)
    expect(
      isPriceRangeCompatible({ min: Number.NaN, max: 20 }, 'regular'),
    ).toBe(false)
  })
})

describe('volumeToY', () => {
  it('stacks volume from the plot bottom', () => {
    expect(volumeToY(100, 100, 100, 0.2)).toBeCloseTo(80, 10)
    expect(volumeToY(50, 100, 100, 0.2)).toBeCloseTo(90, 10)
  })

  it('guards against a zero maximum', () => {
    expect(volumeToY(10, 0, 100, 0.2)).toBe(100)
  })

  it('finds the visible maximum', () => {
    const bars = [
      { time: 0, open: 1, high: 1, low: 1, close: 1, volume: 3 },
      { time: 1, open: 1, high: 1, low: 1, close: 1, volume: 7 },
    ] satisfies Bar[]
    expect(volumeMaxOf(bars)).toBe(7)
  })
})

describe('bar geometry', () => {
  const viewport: ViewportState = { barSpacing: 10, rightOffset: 0 }
  const lastIndex = 99

  it('places the last bar at the right edge', () => {
    expect(barCentreX(lastIndex, lastIndex, viewport, 800)).toBe(800)
  })

  it('places bars left of the last bar one spacing apart', () => {
    expect(barCentreX(lastIndex - 1, lastIndex, viewport, 800)).toBe(790)
  })

  it('round-trips through indexAtX', () => {
    expect(
      indexAtX(
        barCentreX(50, lastIndex, viewport, 800),
        lastIndex,
        viewport,
        800,
      ),
    ).toBe(50)
  })

  it('computes the visible index range with clamping', () => {
    expect(visibleIndexRange(100, viewport, 800)).toEqual({
      first: 19,
      last: 99,
    })
  })

  it('clamps the visible range for narrow data', () => {
    expect(visibleIndexRange(5, viewport, 800)).toEqual({ first: 0, last: 4 })
  })
})
