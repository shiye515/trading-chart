import type { Bar } from './model.js'

export class ChartDataExportError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause })
    this.name = 'ChartDataExportError'
  }
}

export interface ChartDataDownloadEnvironment {
  document: Document
  createObjectURL: (blob: Blob) => string
  revokeObjectURL: (url: string) => void
  defer: (callback: () => void) => void
}

const CSV_HEADER = 'time,open,high,low,close,volume'

function validBar(bar: Bar): boolean {
  return (
    Number.isFinite(bar.time) &&
    Number.isFinite(bar.open) &&
    Number.isFinite(bar.high) &&
    Number.isFinite(bar.low) &&
    Number.isFinite(bar.close) &&
    Number.isFinite(bar.volume) &&
    bar.volume >= 0 &&
    bar.high >= Math.max(bar.open, bar.close, bar.low) &&
    bar.low <= Math.min(bar.open, bar.close, bar.high)
  )
}

function csvField(value: string | number): string {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** Serialize valid source OHLCV bars in chronological order with UTC timestamps. */
export function serializeChartDataCsv(bars: readonly Bar[]): string {
  const rows = bars
    .filter(validBar)
    .map((bar) => ({ bar, time: new Date(bar.time).toISOString() }))
    .sort((left, right) => left.bar.time - right.bar.time)
    .map(({ bar, time }) =>
      [time, bar.open, bar.high, bar.low, bar.close, bar.volume]
        .map(csvField)
        .join(','),
    )
  return [CSV_HEADER, ...rows].join('\r\n')
}

/** Build a safe CSV name from the current symbol and interval. */
export function createChartDataFilename(
  symbol: string,
  interval: string,
  date = new Date(),
): string {
  const safePart = (value: string) =>
    value.replace(/[^a-z0-9_-]+/gi, '_').replace(/^_+|_+$/g, '') || 'chart'
  const timestamp = date.toISOString().replace(/[:.]/g, '-')
  return `${safePart(symbol)}_${safePart(interval)}_${timestamp}_data.csv`
}

function browserDownloadEnvironment(): ChartDataDownloadEnvironment {
  if (
    typeof document === 'undefined' ||
    typeof URL.createObjectURL !== 'function' ||
    typeof URL.revokeObjectURL !== 'function'
  )
    throw new ChartDataExportError('Browser downloads are unavailable.')
  return {
    document,
    createObjectURL: (blob) => URL.createObjectURL(blob),
    revokeObjectURL: (url) => URL.revokeObjectURL(url),
    defer: (callback) => window.setTimeout(callback, 0),
  }
}

/** Download the source bars as a CSV file and release its temporary object URL. */
export function downloadChartDataCsv(
  bars: readonly Bar[],
  filename: string,
  environment: ChartDataDownloadEnvironment = browserDownloadEnvironment(),
): void {
  const csv = serializeChartDataCsv(bars)
  if (!csv.includes('\r\n'))
    throw new ChartDataExportError('No valid chart data is loaded.')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  let objectUrl: string | null = null
  let link: HTMLAnchorElement | null = null
  try {
    objectUrl = environment.createObjectURL(blob)
    link = environment.document.createElement('a')
    link.href = objectUrl
    link.download = filename
    link.hidden = true
    environment.document.body?.appendChild(link)
    link.click()
  } catch (cause) {
    throw new ChartDataExportError('Could not download chart data.', cause)
  } finally {
    link?.remove()
    if (objectUrl)
      environment.defer(() => environment.revokeObjectURL(objectUrl!))
  }
}
