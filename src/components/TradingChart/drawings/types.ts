export type IconMarkerType =
  'starMarker' | 'flagMarker' | 'circleMarker' | 'arrowMarker'
export type PositionDrawingType = 'longPosition' | 'shortPosition'

export type DrawingType =
  | 'trendLine'
  | 'arrowLine'
  | 'polyline'
  | 'curve'
  | 'doubleCurve'
  | 'horizontalLine'
  | 'horizontalRay'
  | 'verticalLine'
  | 'crossLine'
  | 'extendedLine'
  | 'parallelChannel'
  | 'gannBox'
  | 'pitchfork'
  | 'trianglePattern'
  | 'headAndShouldersPattern'
  | 'doubleTopBottomPattern'
  | 'elliottImpulseWave'
  | 'elliottCorrectionWave'
  | 'fibonacciExtension'
  | 'ray'
  | 'rectangle'
  | 'ellipse'
  | 'fibonacciFan'
  | 'fibonacciArcs'
  | 'fibonacciCircles'
  | 'fibonacciSpiral'
  | 'fibonacciWedge'
  | 'brush'
  | 'highlighter'
  | 'callout'
  | 'priceLabel'
  | 'priceNote'
  | 'gannFan'
  | 'fibonacciChannel'
  | 'fibonacciTimeZones'
  | 'fibonacciRetracement'
  | 'text'
  | 'priceRange'
  | 'datePriceRange'
  | 'anchoredVwap'
  | 'fixedRangeVolumeProfile'
  | PositionDrawingType
  | IconMarkerType
export type DrawingTool = 'cursor' | 'measure' | 'zoomIn' | DrawingType
export type DrawingMagnetMode = 'off' | 'weak' | 'strong'

export type DrawingLinePattern = 'solid' | 'dashed' | 'dotted'
export type LineStyleDrawingType = Extract<
  DrawingType,
  | 'trendLine'
  | 'arrowLine'
  | 'polyline'
  | 'curve'
  | 'doubleCurve'
  | 'horizontalLine'
  | 'horizontalRay'
  | 'verticalLine'
  | 'crossLine'
  | 'extendedLine'
  | 'ray'
>

export function isLineStyleDrawingType(
  type: string,
): type is LineStyleDrawingType {
  return (
    type === 'trendLine' ||
    type === 'arrowLine' ||
    type === 'polyline' ||
    type === 'curve' ||
    type === 'doubleCurve' ||
    type === 'horizontalLine' ||
    type === 'horizontalRay' ||
    type === 'verticalLine' ||
    type === 'crossLine' ||
    type === 'extendedLine' ||
    type === 'ray'
  )
}

export function isPositionDrawingType(
  type: string,
): type is PositionDrawingType {
  return type === 'longPosition' || type === 'shortPosition'
}

export function isIconMarkerType(type: string): type is IconMarkerType {
  return (
    type === 'starMarker' ||
    type === 'flagMarker' ||
    type === 'circleMarker' ||
    type === 'arrowMarker'
  )
}

/** UTC milliseconds and raw price, independent of the current viewport. */
export interface DrawingAnchor {
  time: number
  price: number
}

export interface DrawingStyle {
  color: string
  lineWidth: number
  lineStyle?: DrawingLinePattern
}

/** Per-level settings owned by one Fibonacci retracement object. */
export interface FibonacciLevelConfig {
  coefficient: number
  visible: boolean
  label: string
  /** `null` inherits the drawing object's color. */
  color: string | null
}

export interface DrawingObject {
  id: string
  type: DrawingType
  anchors: readonly DrawingAnchor[]
  style: DrawingStyle
  text?: string
  fibLevels?: readonly FibonacciLevelConfig[]
  locked: boolean
  hidden: boolean
}

export interface DrawingState {
  objects: readonly DrawingObject[]
  selectedId: string | null
  tool: DrawingTool
  stayInDrawingMode: boolean
  magnetMode: DrawingMagnetMode
  lockAll: boolean
  hideAll: boolean
}
