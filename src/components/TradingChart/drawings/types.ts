export type IconMarkerType =
  'starMarker' | 'flagMarker' | 'circleMarker' | 'arrowMarker'

export type DrawingType =
  | 'trendLine'
  | 'horizontalLine'
  | 'ray'
  | 'rectangle'
  | 'fibonacciRetracement'
  | 'text'
  | 'priceRange'
  | IconMarkerType
export type DrawingTool = 'cursor' | 'measure' | 'zoomIn' | DrawingType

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
  magnet: boolean
  lockAll: boolean
  hideAll: boolean
}
