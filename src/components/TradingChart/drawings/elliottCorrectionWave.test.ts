import { describe, expect, it } from 'vitest'
import {
  elliottCorrectionWaveGeometry,
  isElliottCorrectionWaveTimeOrderValid,
} from './elliottCorrectionWave.js'
import type { DrawingAnchor } from './types.js'

const anchors: DrawingAnchor[] = [
  { time: 10, price: 100 },
  { time: 20, price: 120 },
  { time: 30, price: 110 },
  { time: 40, price: 130 },
]

describe('Elliott Correction Wave geometry', () => {
  it('connects four correction pivots and labels them 0/A/B/C', () => {
    const points = anchors.map((_, index) => ({
      x: index * 20,
      y: index * 10,
    }))
    const geometry = elliottCorrectionWaveGeometry(points)
    expect(geometry.segments).toHaveLength(3)
    expect(geometry.labels.map(({ text }) => text)).toEqual([
      '0',
      'A',
      'B',
      'C',
    ])
    expect(geometry.labels[2]).toEqual({ text: 'B', x: 46, y: 8 })
  })

  it('builds progressive preview paths only for placed points', () => {
    const geometry = elliottCorrectionWaveGeometry([
      { x: 10, y: 20 },
      { x: 30, y: 40 },
    ])
    expect(geometry.segments).toHaveLength(1)
    expect(geometry.labels.map(({ text }) => text)).toEqual(['0', 'A'])
  })

  it('requires four anchors with strictly increasing UTC times', () => {
    expect(isElliottCorrectionWaveTimeOrderValid(anchors)).toBe(true)
    expect(isElliottCorrectionWaveTimeOrderValid(anchors.slice(0, 3))).toBe(
      false,
    )
    expect(
      isElliottCorrectionWaveTimeOrderValid([
        anchors[0]!,
        anchors[1]!,
        { ...anchors[2]!, time: anchors[1]!.time },
        anchors[3]!,
      ]),
    ).toBe(false)
  })
})
