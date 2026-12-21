import type {
  ElliottImpulseWaveGeometry,
  ElliottImpulseWavePoint,
} from './elliottImpulseWave.js'
import type { DrawingAnchor } from './types.js'

const ELLIOTT_CORRECTION_WAVE_LABELS = ['0', 'A', 'B', 'C'] as const

export function isElliottCorrectionWaveTimeOrderValid(
  anchors: readonly DrawingAnchor[],
): boolean {
  return (
    anchors.length === 4 &&
    anchors.every(
      (anchor, index) => index === 0 || anchor.time > anchors[index - 1]!.time,
    )
  )
}

export function elliottCorrectionWaveGeometry(
  points: readonly ElliottImpulseWavePoint[],
): ElliottImpulseWaveGeometry {
  const visible = points.slice(0, ELLIOTT_CORRECTION_WAVE_LABELS.length)
  const segments: [ElliottImpulseWavePoint, ElliottImpulseWavePoint][] = []
  for (let index = 1; index < visible.length; index++)
    segments.push([visible[index - 1]!, visible[index]!])
  return {
    segments,
    labels: visible.map((point, index) => ({
      text: ELLIOTT_CORRECTION_WAVE_LABELS[index]!,
      x: point.x + 6,
      y: point.y - 12,
    })),
  }
}
