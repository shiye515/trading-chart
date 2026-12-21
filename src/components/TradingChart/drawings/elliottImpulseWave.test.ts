import { describe, expect, it } from 'vitest'
import {
  elliottImpulseWaveGeometry,
  isElliottImpulseWaveTimeOrderValid,
} from './elliottImpulseWave.js'
import type { DrawingAnchor } from './types.js'

const anchors: DrawingAnchor[] = Array.from({ length: 6 }, (_, index) => ({
  time: (index + 1) * 60_000,
  price: 100 + (index % 2 === 0 ? 10 : -8),
}))

describe('Elliott Impulse Wave geometry', () => {
  it('connects six pivots and labels them 0 through 5', () => {
    const points = Array.from({ length: anchors.length }, (_, index) => ({
      x: index * 20,
      y: index * 10,
    }))
    const geometry = elliottImpulseWaveGeometry(points)
    expect(geometry.segments).toHaveLength(5)
    expect(geometry.labels.map(({ text }) => text)).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
    ])
    expect(geometry.labels[3]).toEqual({ text: '3', x: 66, y: 18 })
  })

  it('builds partial preview paths without inventing unplaced labels', () => {
    const geometry = elliottImpulseWaveGeometry([
      { x: 10, y: 20 },
      { x: 30, y: 40 },
      { x: 50, y: 25 },
    ])
    expect(geometry.segments).toHaveLength(2)
    expect(geometry.labels.map(({ text }) => text)).toEqual(['0', '1', '2'])
  })

  it('requires six anchors with strictly increasing UTC times', () => {
    expect(isElliottImpulseWaveTimeOrderValid(anchors)).toBe(true)
    expect(isElliottImpulseWaveTimeOrderValid(anchors.slice(0, 5))).toBe(false)
    expect(
      isElliottImpulseWaveTimeOrderValid([
        anchors[0]!,
        anchors[1]!,
        { ...anchors[2]!, time: anchors[1]!.time },
        ...anchors.slice(3),
      ]),
    ).toBe(false)
    expect(
      isElliottImpulseWaveTimeOrderValid([
        anchors[0]!,
        anchors[1]!,
        anchors[3]!,
        anchors[2]!,
        anchors[4]!,
        anchors[5]!,
      ]),
    ).toBe(false)
  })
})
