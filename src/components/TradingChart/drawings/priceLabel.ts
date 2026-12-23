import type { ChartGeometry } from '../renderer.js'
import { calloutConnectorFor, type CalloutPoint } from './callout.js'
import {
  layoutTextAnnotation,
  type TextAnnotationLayout,
} from './textAnnotation.js'

const LABEL_GAP = 8

export interface PriceLabelBox {
  x: number
  y: number
  width: number
  height: number
}

export interface PriceLabelGeometry {
  anchor: CalloutPoint
  box: PriceLabelBox
  textLayout: TextAnnotationLayout
  connector: [CalloutPoint, CalloutPoint]
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value))
}

export function priceLabelGeometryFor(
  anchor: CalloutPoint,
  text: string,
  geometry: Pick<ChartGeometry, 'plotX' | 'plotWidth' | 'plotHeight'>,
): PriceLabelGeometry | null {
  if (
    !Number.isFinite(anchor.x) ||
    !Number.isFinite(anchor.y) ||
    !Number.isFinite(geometry.plotX) ||
    !Number.isFinite(geometry.plotWidth) ||
    !Number.isFinite(geometry.plotHeight) ||
    geometry.plotWidth <= 0 ||
    geometry.plotHeight <= 0 ||
    !text.trim()
  )
    return null
  const textLayout = layoutTextAnnotation(text)
  if (
    textLayout.width > geometry.plotWidth ||
    textLayout.height > geometry.plotHeight
  )
    return null
  const plotRight = geometry.plotX + geometry.plotWidth
  const preferRight = anchor.x + LABEL_GAP + textLayout.width <= plotRight
  const proposedX = preferRight
    ? anchor.x + LABEL_GAP
    : anchor.x - LABEL_GAP - textLayout.width
  const x = clamp(proposedX, geometry.plotX, plotRight - textLayout.width)
  const y = clamp(
    anchor.y - textLayout.height / 2,
    0,
    geometry.plotHeight - textLayout.height,
  )
  const connector = calloutConnectorFor(anchor, { x, y }, textLayout)
  if (!connector) return null
  return {
    anchor,
    box: { x, y, width: textLayout.width, height: textLayout.height },
    textLayout,
    connector,
  }
}
