import { describe, expect, it } from 'vitest'
import { fitViewport } from '../model.js'
import { computeGeometry, createViewportBounds } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import {
  calculateGannFanTargets,
  GANN_FAN_ANGLES,
  gannFanPathsFor,
} from './gannFan.js'
import type { DrawingAnchor } from './types.js'

const angles = GANN_FAN_ANGLES.map(({ label }) => label)

describe('Gann Fan geometry', () => {
  it('projects all nine ratios and calibrates 1x1 through the second point', () => {
    const targets = calculateGannFanTargets(100, 140, 4, 4, 'regular')

    expect(angles).toEqual([
      '1x8',
      '1x4',
      '1x3',
      '1x2',
      '1x1',
      '2x1',
      '3x1',
      '4x1',
      '8x1',
    ])
    expect(targets.map(({ angle }) => angle)).toEqual(angles)
    expect(targets.find(({ angle }) => angle === '1x8')?.price).toBeCloseTo(105)
    expect(targets.find(({ angle }) => angle === '1x1')?.price).toBeCloseTo(140)
    expect(targets.find(({ angle }) => angle === '2x1')?.price).toBeCloseTo(180)
  })

  it('projects falling slopes downward from the origin', () => {
    const targets = calculateGannFanTargets(140, 100, 4, 4, 'regular')

    expect(targets.find(({ angle }) => angle === '1x1')?.price).toBeCloseTo(100)
    expect(targets.find(({ angle }) => angle === '2x1')?.price).toBeCloseTo(60)
    expect(targets.find(({ angle }) => angle === '1x8')?.price).toBeCloseTo(135)
  })

  it('uses geometric price distance on log scales', () => {
    const targets = calculateGannFanTargets(100, 400, 4, 4, 'log')

    expect(targets.find(({ angle }) => angle === '1x1')?.price).toBeCloseTo(400)
    expect(targets.find(({ angle }) => angle === '1x2')?.price).toBeCloseTo(200)
    expect(targets.find(({ angle }) => angle === '2x1')?.price).toBeCloseTo(
      1600,
    )
  })

  it('rejects invalid or degenerate calibration', () => {
    expect(calculateGannFanTargets(100, 140, 0, 4, 'regular')).toEqual([])
    expect(calculateGannFanTargets(100, 100, 4, 4, 'regular')).toEqual([])
    expect(calculateGannFanTargets(100, 400, 4, 4, 'log')).toHaveLength(9)
    expect(calculateGannFanTargets(-100, 400, 4, 4, 'log')).toEqual([])
    expect(calculateGannFanTargets(100, 140, 4, Number.NaN, 'regular')).toEqual(
      [],
    )
    expect(calculateGannFanTargets(1, 1e308, 1e-300, 1e300, 'regular')).toEqual(
      [],
    )
  })

  it('projects nine paths to the visible right edge and supports offscreen origins', () => {
    const bars = Array.from({ length: 5 }, (_, index) => ({
      time: index * 60_000,
      open: 100,
      high: 110,
      low: 90,
      close: 105,
      volume: 10,
    }))
    const geometry = computeGeometry(800, 600)
    const scale = createPriceScale(
      { min: 50, max: 500 },
      100,
      geometry.plotHeight,
      DEFAULT_PRICE_SCALE,
    )
    if (!scale) throw new Error('expected a valid price scale')
    const viewport = fitViewport(
      bars.length,
      createViewportBounds(geometry.plotWidth),
    )
    const anchors: DrawingAnchor[] = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[3]!.time, price: 140 },
    ]
    const paths = gannFanPathsFor(anchors, bars, viewport, geometry, scale)
    const pannedPaths = gannFanPathsFor(
      anchors,
      bars,
      { ...viewport, rightOffset: 20 },
      geometry,
      scale,
    )

    expect(paths).toHaveLength(9)
    expect(
      paths.every(
        (path) => path.segment[1].x === geometry.plotX + geometry.plotWidth,
      ),
    ).toBe(true)
    expect(pannedPaths).toHaveLength(9)
    expect(pannedPaths[0]!.segment[0].x).toBeLessThan(geometry.plotX)
  })
})
