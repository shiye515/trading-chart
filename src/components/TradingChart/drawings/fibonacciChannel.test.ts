import { describe, expect, it } from 'vitest'
import { fitViewport } from '../model.js'
import { computeGeometry, createViewportBounds } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import {
  calculateFibonacciChannelPricesAtTime,
  fibonacciChannelPathsFor,
  FIBONACCI_CHANNEL_RATIOS,
} from './fibonacciChannel.js'
import type { DrawingAnchor } from './types.js'

const anchors: DrawingAnchor[] = [
  { time: 1, price: 100 },
  { time: 3, price: 120 },
  { time: 2, price: 115 },
]

describe('Fibonacci Channel geometry', () => {
  it('projects the default ratios through the offset anchor', () => {
    const atOffset = calculateFibonacciChannelPricesAtTime(
      anchors,
      2,
      'regular',
    )
    const atEnd = calculateFibonacciChannelPricesAtTime(anchors, 3, 'regular')

    expect(FIBONACCI_CHANNEL_RATIOS).toEqual([
      0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618,
    ])
    expect(atOffset?.map((level) => level.ratio)).toEqual([
      ...FIBONACCI_CHANNEL_RATIOS,
    ])
    expect(atOffset?.find((level) => level.ratio === 0)?.price).toBeCloseTo(110)
    expect(atOffset?.find((level) => level.ratio === 1)?.price).toBeCloseTo(115)
    expect(atOffset?.find((level) => level.ratio === 0.5)?.price).toBeCloseTo(
      112.5,
    )
    expect(atEnd?.find((level) => level.ratio === 1)?.price).toBeCloseTo(125)
  })

  it('uses log-price interpolation for log scales', () => {
    const logAnchors: DrawingAnchor[] = [
      { time: 1, price: 100 },
      { time: 3, price: 400 },
      { time: 2, price: 220 },
    ]
    const levels = calculateFibonacciChannelPricesAtTime(logAnchors, 2, 'log')
    expect(levels?.find((level) => level.ratio === 0)?.price).toBeCloseTo(200)
    expect(levels?.find((level) => level.ratio === 1)?.price).toBeCloseTo(220)
    expect(levels?.find((level) => level.ratio === 0.5)?.price).toBeCloseTo(
      Math.sqrt(200 * 220),
    )
  })

  it('rejects invalid anchors and zero offsets', () => {
    expect(
      calculateFibonacciChannelPricesAtTime(
        [{ time: 1, price: 100 }, { time: 1, price: 120 }, anchors[2]!],
        2,
        'regular',
      ),
    ).toBeNull()
    expect(
      calculateFibonacciChannelPricesAtTime(
        [anchors[0]!, anchors[1]!, { time: 2, price: 110 }],
        2,
        'regular',
      ),
    ).toBeNull()
    expect(
      calculateFibonacciChannelPricesAtTime(
        [{ time: 1, price: -10 }, anchors[1]!, anchors[2]!],
        2,
        'log',
      ),
    ).toBeNull()
    expect(
      calculateFibonacciChannelPricesAtTime(
        [{ time: 1, price: Number.NaN }, anchors[1]!, anchors[2]!],
        2,
        'regular',
      ),
    ).toBeNull()
  })

  it('projects all valid levels from the first anchor to the plot edge', () => {
    const bars = [1, 2, 3].map((time) => ({
      time,
      open: 100,
      high: 130,
      low: 90,
      close: 110,
      volume: 1,
    }))
    const geometry = computeGeometry(800, 600)
    const viewport = fitViewport(
      bars.length,
      createViewportBounds(geometry.plotWidth),
    )
    const scale = createPriceScale(
      { min: 50, max: 200 },
      100,
      geometry.plotHeight,
      DEFAULT_PRICE_SCALE,
    )
    if (!scale) throw new Error('expected a valid price scale')
    const paths = fibonacciChannelPathsFor(
      anchors,
      bars,
      viewport,
      geometry,
      scale,
    )

    expect(paths).toHaveLength(FIBONACCI_CHANNEL_RATIOS.length)
    expect(paths.every((path) => Number.isFinite(path.segment[1].y))).toBe(true)
    expect(
      paths.every(
        (path) => path.segment[1].x === geometry.plotX + geometry.plotWidth,
      ),
    ).toBe(true)
  })
})
