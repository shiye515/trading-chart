import type { DrawingAnchor } from './types.js'

export interface ElliottImpulseWavePoint {
  x: number
  y: number
}

export interface ElliottImpulseWaveLabel extends ElliottImpulseWavePoint {
  text: string
}

export interface ElliottImpulseWaveGeometry {
  segments: readonly (readonly [
    ElliottImpulseWavePoint,
    ElliottImpulseWavePoint,
  ])[]
  labels: readonly ElliottImpulseWaveLabel[]
}

export function isElliottImpulseWaveTimeOrderValid(
  anchors: readonly DrawingAnchor[],
): boolean {
  return (
    anchors.length === 6 &&
    anchors.every(
      (anchor, index) => index === 0 || anchor.time > anchors[index - 1]!.time,
    )
  )
}

export function elliottImpulseWaveGeometry(
  points: readonly ElliottImpulseWavePoint[],
): ElliottImpulseWaveGeometry {
  const visible = points.slice(0, 6)
  const segments: [ElliottImpulseWavePoint, ElliottImpulseWavePoint][] = []
  for (let index = 1; index < visible.length; index++)
    segments.push([visible[index - 1]!, visible[index]!])
  return {
    segments,
    labels: visible.map((point, index) => ({
      text: String(index),
      x: point.x + 6,
      y: point.y - 12,
    })),
  }
}
