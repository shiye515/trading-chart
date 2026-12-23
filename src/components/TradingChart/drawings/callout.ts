import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import type { PriceScale } from '../scale.js'
import { drawingAnchorToPoint } from './coordinates.js'
import {
  layoutTextAnnotation,
  type TextAnnotationLayout,
} from './textAnnotation.js'
import type { DrawingAnchor } from './types.js'

export interface CalloutPoint {
  x: number
  y: number
}

export interface CalloutBox {
  x: number
  y: number
  width: number
  height: number
}

export interface CalloutGeometry {
  target: CalloutPoint
  box: CalloutBox
  textLayout: TextAnnotationLayout
  connector: [CalloutPoint, CalloutPoint]
}

export function calloutConnectorFor(
  target: CalloutPoint,
  boxOrigin: CalloutPoint,
  layout: TextAnnotationLayout,
): [CalloutPoint, CalloutPoint] | null {
  if (
    !Number.isFinite(target.x + target.y + boxOrigin.x + boxOrigin.y) ||
    !Number.isFinite(layout.width) ||
    !Number.isFinite(layout.height) ||
    layout.width <= 0 ||
    layout.height <= 0
  )
    return null
  const centerX = boxOrigin.x + layout.width / 2
  const centerY = boxOrigin.y + layout.height / 2
  const deltaX = target.x - centerX
  const deltaY = target.y - centerY
  if (Math.hypot(deltaX, deltaY) < 1e-6)
    return [target, { x: centerX, y: boxOrigin.y }]
  const scaleX =
    Math.abs(deltaX) < 1e-9
      ? Number.POSITIVE_INFINITY
      : layout.width / 2 / Math.abs(deltaX)
  const scaleY =
    Math.abs(deltaY) < 1e-9
      ? Number.POSITIVE_INFINITY
      : layout.height / 2 / Math.abs(deltaY)
  const factor = Math.min(scaleX, scaleY)
  const edge = {
    x: centerX + deltaX * factor,
    y: centerY + deltaY * factor,
  }
  if (!Number.isFinite(edge.x + edge.y)) return null
  return [target, edge]
}

export function calloutGeometryFor(
  anchors: readonly DrawingAnchor[],
  text: string,
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): CalloutGeometry | null {
  const targetAnchor = anchors[0]
  const boxAnchor = anchors[1]
  if (!targetAnchor || !boxAnchor || !text.trim()) return null
  const target = drawingAnchorToPoint(
    targetAnchor,
    bars,
    viewport,
    geometry,
    scale,
  )
  const boxPoint = drawingAnchorToPoint(
    boxAnchor,
    bars,
    viewport,
    geometry,
    scale,
  )
  if (!target || !boxPoint) return null
  const textLayout = layoutTextAnnotation(text)
  const connector = calloutConnectorFor(target, boxPoint, textLayout)
  if (!connector) return null
  return {
    target,
    box: {
      x: boxPoint.x,
      y: boxPoint.y,
      width: textLayout.width,
      height: textLayout.height,
    },
    textLayout,
    connector,
  }
}
