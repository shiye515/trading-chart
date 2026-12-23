import type { DrawingTool } from './drawings/types.js'

export const QUICK_SEARCH_CATEGORIES = [
  'Drawings',
  'UI settings',
  'Functions',
] as const

export type QuickSearchCategory = (typeof QUICK_SEARCH_CATEGORIES)[number]
export type QuickSearchSettingsTab =
  'Symbol' | 'Status line' | 'Scales' | 'Appearance'

export type QuickSearchAction =
  | { type: 'drawing'; tool: DrawingTool }
  | { type: 'settings'; tab: QuickSearchSettingsTab }
  | {
      type: 'dialog'
      dialog:
        | 'symbol'
        | 'indicators'
        | 'goTo'
        | 'objectTree'
        | 'timezone'
        | 'saveLayout'
        | 'chartLayouts'
    }
  | {
      type: 'function'
      command:
        | 'resetChart'
        | 'toggleFullscreen'
        | 'removeAllDrawings'
        | 'exportChartData'
        | 'downloadSnapshot'
        | 'copySnapshot'
    }

export interface QuickSearchCommand {
  id: string
  category: QuickSearchCategory
  label: string
  aliases: readonly string[]
  action: QuickSearchAction
  available: boolean
}

export interface QuickSearchAvailability {
  hasDrawings: boolean
  layoutStorage: boolean
  fullscreen: boolean
  snapshot: boolean
  clipboardImage: boolean
  hasChartData?: boolean
}

export interface QuickSearchGroup {
  category: QuickSearchCategory
  commands: readonly QuickSearchCommand[]
}

/** Commands implemented by this chart; symbol result lookup stays in Datafeed. */
export function createQuickSearchCommands({
  hasDrawings,
  layoutStorage,
  fullscreen,
  snapshot,
  clipboardImage,
  hasChartData = true,
}: QuickSearchAvailability): QuickSearchCommand[] {
  return [
    {
      id: 'drawing.cursor',
      category: 'Drawings',
      label: 'Cursor',
      aliases: ['select', 'pointer'],
      action: { type: 'drawing', tool: 'cursor' },
      available: true,
    },
    {
      id: 'drawing.trendLine',
      category: 'Drawings',
      label: 'Trend line',
      aliases: ['line'],
      action: { type: 'drawing', tool: 'trendLine' },
      available: true,
    },
    {
      id: 'drawing.arrowLine',
      category: 'Drawings',
      label: 'Arrow line',
      aliases: ['arrow line', 'directional arrow'],
      action: { type: 'drawing', tool: 'arrowLine' },
      available: true,
    },
    {
      id: 'drawing.polyline',
      category: 'Drawings',
      label: 'Polyline',
      aliases: ['polyline', 'path'],
      action: { type: 'drawing', tool: 'polyline' },
      available: true,
    },
    {
      id: 'drawing.curve',
      category: 'Drawings',
      label: 'Curve',
      aliases: ['curve', 'quadratic curve'],
      action: { type: 'drawing', tool: 'curve' },
      available: true,
    },
    {
      id: 'drawing.doubleCurve',
      category: 'Drawings',
      label: 'Double Curve',
      aliases: ['double curve', 'paired curve'],
      action: { type: 'drawing', tool: 'doubleCurve' },
      available: true,
    },
    {
      id: 'drawing.fixedRangeVolumeProfile',
      category: 'Drawings',
      label: 'Fixed Range Volume Profile',
      aliases: ['fixed volume profile', 'volume at price range'],
      action: { type: 'drawing', tool: 'fixedRangeVolumeProfile' },
      available: true,
    },
    {
      id: 'drawing.horizontalLine',
      category: 'Drawings',
      label: 'Horizontal line',
      aliases: ['price line'],
      action: { type: 'drawing', tool: 'horizontalLine' },
      available: true,
    },
    {
      id: 'drawing.ray',
      category: 'Drawings',
      label: 'Ray',
      aliases: ['extended line'],
      action: { type: 'drawing', tool: 'ray' },
      available: true,
    },
    {
      id: 'drawing.rectangle',
      category: 'Drawings',
      label: 'Rectangle',
      aliases: ['box', 'shape'],
      action: { type: 'drawing', tool: 'rectangle' },
      available: true,
    },
    {
      id: 'drawing.gannBox',
      category: 'Drawings',
      label: 'Gann Box',
      aliases: ['gann box', 'gann grid'],
      action: { type: 'drawing', tool: 'gannBox' },
      available: true,
    },
    {
      id: 'drawing.fibonacciRetracement',
      category: 'Drawings',
      label: 'Fibonacci retracement',
      aliases: ['fib', 'fibonacci'],
      action: { type: 'drawing', tool: 'fibonacciRetracement' },
      available: true,
    },
    {
      id: 'drawing.fibonacciFan',
      category: 'Drawings',
      label: 'Fibonacci Fan',
      aliases: ['fib fan', 'fan'],
      action: { type: 'drawing', tool: 'fibonacciFan' },
      available: true,
    },
    {
      id: 'drawing.fibonacciArcs',
      category: 'Drawings',
      label: 'Fibonacci Arcs',
      aliases: ['fib arcs', 'arcs'],
      action: { type: 'drawing', tool: 'fibonacciArcs' },
      available: true,
    },
    {
      id: 'drawing.fibonacciCircles',
      category: 'Drawings',
      label: 'Fibonacci Circles',
      aliases: ['fib circles', 'circles'],
      action: { type: 'drawing', tool: 'fibonacciCircles' },
      available: true,
    },
    {
      id: 'drawing.fibonacciSpiral',
      category: 'Drawings',
      label: 'Fibonacci Spiral',
      aliases: ['fib spiral', 'spiral'],
      action: { type: 'drawing', tool: 'fibonacciSpiral' },
      available: true,
    },
    {
      id: 'drawing.fibonacciWedge',
      category: 'Drawings',
      label: 'Fibonacci Wedge',
      aliases: ['fib wedge', 'wedge'],
      action: { type: 'drawing', tool: 'fibonacciWedge' },
      available: true,
    },
    {
      id: 'drawing.brush',
      category: 'Drawings',
      label: 'Brush',
      aliases: ['freehand', 'draw brush'],
      action: { type: 'drawing', tool: 'brush' },
      available: true,
    },
    {
      id: 'drawing.highlighter',
      category: 'Drawings',
      label: 'Highlighter',
      aliases: ['highlight', 'marker highlighter'],
      action: { type: 'drawing', tool: 'highlighter' },
      available: true,
    },
    {
      id: 'drawing.callout',
      category: 'Drawings',
      label: 'Callout',
      aliases: ['comment callout', 'label leader'],
      action: { type: 'drawing', tool: 'callout' },
      available: true,
    },
    {
      id: 'drawing.priceLabel',
      category: 'Drawings',
      label: 'Price Label',
      aliases: ['price tag', 'price marker'],
      action: { type: 'drawing', tool: 'priceLabel' },
      available: true,
    },
    {
      id: 'drawing.priceNote',
      category: 'Drawings',
      label: 'Price Note',
      aliases: ['price note', 'annotated price'],
      action: { type: 'drawing', tool: 'priceNote' },
      available: true,
    },
    {
      id: 'drawing.gannFan',
      category: 'Drawings',
      label: 'Gann Fan',
      aliases: ['gann', 'gann angles'],
      action: { type: 'drawing', tool: 'gannFan' },
      available: true,
    },
    {
      id: 'drawing.fibonacciChannel',
      category: 'Drawings',
      label: 'Fibonacci Channel',
      aliases: ['fib channel', 'channel'],
      action: { type: 'drawing', tool: 'fibonacciChannel' },
      available: true,
    },
    {
      id: 'drawing.fibonacciTimeZones',
      category: 'Drawings',
      label: 'Fibonacci Time Zones',
      aliases: ['fib time zones', 'time zones'],
      action: { type: 'drawing', tool: 'fibonacciTimeZones' },
      available: true,
    },
    {
      id: 'drawing.doubleTopBottomPattern',
      category: 'Drawings',
      label: 'Double Top/Bottom pattern',
      aliases: ['double top', 'double bottom'],
      action: { type: 'drawing', tool: 'doubleTopBottomPattern' },
      available: true,
    },
    {
      id: 'drawing.elliottImpulseWave',
      category: 'Drawings',
      label: 'Elliott Impulse Wave',
      aliases: ['elliott wave', 'impulse wave'],
      action: { type: 'drawing', tool: 'elliottImpulseWave' },
      available: true,
    },
    {
      id: 'drawing.elliottCorrectionWave',
      category: 'Drawings',
      label: 'Elliott Correction Wave',
      aliases: ['elliott correction', 'correction wave'],
      action: { type: 'drawing', tool: 'elliottCorrectionWave' },
      available: true,
    },
    {
      id: 'settings.symbol',
      category: 'UI settings',
      label: 'Symbol settings',
      aliases: ['instrument settings'],
      action: { type: 'settings', tab: 'Symbol' },
      available: true,
    },
    {
      id: 'settings.statusLine',
      category: 'UI settings',
      label: 'Status line',
      aliases: ['ohlc', 'volume', 'change values'],
      action: { type: 'settings', tab: 'Status line' },
      available: true,
    },
    {
      id: 'settings.scales',
      category: 'UI settings',
      label: 'Scales',
      aliases: ['price scale', 'auto scale', 'log scale'],
      action: { type: 'settings', tab: 'Scales' },
      available: true,
    },
    {
      id: 'settings.appearance',
      category: 'UI settings',
      label: 'Appearance',
      aliases: ['theme', 'light', 'dark'],
      action: { type: 'settings', tab: 'Appearance' },
      available: true,
    },
    {
      id: 'function.symbolSearch',
      category: 'Functions',
      label: 'Symbol search',
      aliases: ['search symbol', 'ticker'],
      action: { type: 'dialog', dialog: 'symbol' },
      available: true,
    },
    {
      id: 'function.indicators',
      category: 'Functions',
      label: 'Indicators',
      aliases: ['add indicator', 'studies'],
      action: { type: 'dialog', dialog: 'indicators' },
      available: true,
    },
    {
      id: 'function.goTo',
      category: 'Functions',
      label: 'Go to date',
      aliases: ['date', 'time'],
      action: { type: 'dialog', dialog: 'goTo' },
      available: true,
    },
    {
      id: 'function.objectTree',
      category: 'Functions',
      label: 'Object tree',
      aliases: ['drawing objects'],
      action: { type: 'dialog', dialog: 'objectTree' },
      available: true,
    },
    {
      id: 'function.timezone',
      category: 'Functions',
      label: 'Timezone',
      aliases: ['time zone'],
      action: { type: 'dialog', dialog: 'timezone' },
      available: true,
    },
    {
      id: 'function.saveLayout',
      category: 'Functions',
      label: 'Save chart layout',
      aliases: ['save layout'],
      action: { type: 'dialog', dialog: 'saveLayout' },
      available: layoutStorage,
    },
    {
      id: 'function.chartLayouts',
      category: 'Functions',
      label: 'Chart layouts',
      aliases: ['load layout', 'layouts'],
      action: { type: 'dialog', dialog: 'chartLayouts' },
      available: layoutStorage,
    },
    {
      id: 'function.resetChart',
      category: 'Functions',
      label: 'Reset chart',
      aliases: ['reset view', 'reset zoom'],
      action: { type: 'function', command: 'resetChart' },
      available: true,
    },
    {
      id: 'function.fullscreen',
      category: 'Functions',
      label: 'Toggle full screen',
      aliases: ['fullscreen', 'maximize chart'],
      action: { type: 'function', command: 'toggleFullscreen' },
      available: fullscreen,
    },
    {
      id: 'function.removeDrawings',
      category: 'Functions',
      label: 'Remove all drawings',
      aliases: ['clear drawings', 'delete drawings'],
      action: { type: 'function', command: 'removeAllDrawings' },
      available: hasDrawings,
    },
    {
      id: 'function.exportChartData',
      category: 'Functions',
      label: 'Export chart data',
      aliases: ['csv', 'download data', 'OHLCV export'],
      action: { type: 'function', command: 'exportChartData' },
      available: hasChartData,
    },
    {
      id: 'function.downloadSnapshot',
      category: 'Functions',
      label: 'Download chart image',
      aliases: ['snapshot', 'png image'],
      action: { type: 'function', command: 'downloadSnapshot' },
      available: snapshot,
    },
    {
      id: 'function.copySnapshot',
      category: 'Functions',
      label: 'Copy chart image',
      aliases: ['copy snapshot', 'clipboard image'],
      action: { type: 'function', command: 'copySnapshot' },
      available: clipboardImage,
    },
  ]
}

/** Filter labels and aliases locally without invoking chart data sources. */
export function filterQuickSearchCommands(
  commands: readonly QuickSearchCommand[],
  query: string,
): QuickSearchCommand[] {
  const normalized = query.trim().toLowerCase()
  return commands.filter(
    (command) =>
      command.available &&
      (!normalized ||
        [command.label, ...command.aliases].some((value) =>
          value.toLowerCase().includes(normalized),
        )),
  )
}

/** Preserve the product's category order while omitting empty groups. */
export function groupQuickSearchCommands(
  commands: readonly QuickSearchCommand[],
): QuickSearchGroup[] {
  return QUICK_SEARCH_CATEGORIES.flatMap((category) => {
    const items = commands.filter(
      (command) => command.available && command.category === category,
    )
    return items.length ? [{ category, commands: items }] : []
  })
}
