import { describe, expect, it } from 'vitest'
import {
  calculateFibonacciFanTargets,
  projectFibonacciFanRay,
} from './fibonacciFan.js'
import type { ChartGeometry } from '../renderer.js'

const geometry = { plotX: 10, plotWidth: 100 } as ChartGeometry

describe('Fibonacci Fan geometry', () => {
  it('interpolates three targets in ascending and descending price directions', () => {
    const rising = calculateFibonacciFanTargets(100, 200, 'regular')
    const falling = calculateFibonacciFanTargets(200, 100, 'regular')
    expect(rising.map(({ ratio }) => ratio)).toEqual([0.382, 0.5, 0.618])
    expect(falling.map(({ ratio }) => ratio)).toEqual([0.382, 0.5, 0.618])
    expect(rising[0]!.price).toBeCloseTo(138.2)
    expect(rising[1]!.price).toBeCloseTo(150)
    expect(rising[2]!.price).toBeCloseTo(161.8)
    expect(falling[0]!.price).toBeCloseTo(161.8)
    expect(falling[1]!.price).toBeCloseTo(150)
    expect(falling[2]!.price).toBeCloseTo(138.2)
  })

  it('uses geometric interpolation on log scales and omits invalid prices', () => {
    const targets = calculateFibonacciFanTargets(100, 400, 'log')
    expect(targets[0]!.price).toBeCloseTo(100 * 4 ** 0.382)
    expect(targets[1]!.price).toBeCloseTo(200)
    expect(targets[2]!.price).toBeCloseTo(100 * 4 ** 0.618)
    expect(calculateFibonacciFanTargets(-100, 400, 'log')).toEqual([])
  })

  it('extends rays toward the endpoint direction and rejects invalid geometry', () => {
    expect(
      projectFibonacciFanRay({ x: 20, y: 80 }, { x: 60, y: 40 }, geometry),
    ).toEqual([
      { x: 20, y: 80 },
      { x: 110, y: -10 },
    ])
    expect(
      projectFibonacciFanRay({ x: 100, y: 80 }, { x: 60, y: 40 }, geometry),
    ).toEqual([
      { x: 100, y: 80 },
      { x: 10, y: -10 },
    ])
    expect(
      projectFibonacciFanRay(
        { x: 5, y: 10 },
        { x: 0, y: Number.NaN },
        geometry,
      ),
    ).toBeNull()
  })
})
