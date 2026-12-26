import type { DrawingTool } from './drawings/types.js'

/** Individual controls in the top toolbar. Omitted options stay visible. */
export interface ChartTopToolbarOptions {
  symbolSearch?: boolean
  compare?: boolean
  interval?: boolean
  chartStyle?: boolean
  indicators?: boolean
  indicatorTemplates?: boolean
  undo?: boolean
  redo?: boolean
  saveLayout?: boolean
  chartLayouts?: boolean
  quickSearch?: boolean
  settings?: boolean
  fullscreen?: boolean
  snapshot?: boolean
}

/** Individual controls in the bottom toolbar. Omitted options stay visible. */
export interface ChartBottomToolbarOptions {
  rangeTabs?: boolean
  goToDate?: boolean
  goToLatest?: boolean
  barReplay?: boolean
  timezone?: boolean
  session?: boolean
  percentScale?: boolean
  logScale?: boolean
  autoScale?: boolean
}

/** Individual drawing tools and object controls in the left toolbar. */
export interface ChartDrawingToolbarOptions {
  /** Each drawing tool defaults to visible unless explicitly set to `false`. */
  tools?: Partial<Record<DrawingTool, boolean>>
  magnetMode?: boolean
  stayInDrawingMode?: boolean
  lockAll?: boolean
  hideAll?: boolean
  removeAll?: boolean
  objectTree?: boolean
  toggleVisibility?: boolean
}

export const DRAWING_TOOL_IDS: readonly DrawingTool[] = [
  'cursor',
  'trendLine',
  'arrowLine',
  'polyline',
  'curve',
  'doubleCurve',
  'horizontalLine',
  'horizontalRay',
  'verticalLine',
  'crossLine',
  'extendedLine',
  'ray',
  'fibonacciRetracement',
  'fibonacciFan',
  'fibonacciArcs',
  'fibonacciCircles',
  'fibonacciSpiral',
  'fibonacciWedge',
  'gannFan',
  'fibonacciChannel',
  'fibonacciTimeZones',
  'fibonacciExtension',
  'trianglePattern',
  'headAndShouldersPattern',
  'doubleTopBottomPattern',
  'elliottImpulseWave',
  'elliottCorrectionWave',
  'priceRange',
  'datePriceRange',
  'anchoredVwap',
  'fixedRangeVolumeProfile',
  'longPosition',
  'shortPosition',
  'rectangle',
  'ellipse',
  'parallelChannel',
  'gannBox',
  'pitchfork',
  'text',
  'brush',
  'highlighter',
  'callout',
  'priceLabel',
  'priceNote',
  'starMarker',
  'flagMarker',
  'circleMarker',
  'arrowMarker',
  'measure',
  'zoomIn',
]

export const DEFAULT_TOP_TOOLBAR_OPTIONS: Required<ChartTopToolbarOptions> = {
  symbolSearch: true,
  compare: true,
  interval: true,
  chartStyle: true,
  indicators: true,
  indicatorTemplates: true,
  undo: true,
  redo: true,
  saveLayout: true,
  chartLayouts: true,
  quickSearch: true,
  settings: true,
  fullscreen: true,
  snapshot: true,
}

export const DEFAULT_BOTTOM_TOOLBAR_OPTIONS: Required<ChartBottomToolbarOptions> =
  {
    rangeTabs: true,
    goToDate: true,
    goToLatest: true,
    barReplay: true,
    timezone: true,
    session: true,
    percentScale: true,
    logScale: true,
    autoScale: true,
  }

export const DEFAULT_DRAWING_TOOLBAR_OPTIONS: Required<
  Omit<ChartDrawingToolbarOptions, 'tools'>
> = {
  magnetMode: true,
  stayInDrawingMode: true,
  lockAll: true,
  hideAll: true,
  removeAll: true,
  objectTree: true,
  toggleVisibility: true,
}
