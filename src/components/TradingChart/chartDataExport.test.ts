import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Bar } from './model.js'
import {
  ChartDataExportError,
  createChartDataFilename,
  downloadChartDataCsv,
  serializeChartDataCsv,
  type ChartDataDownloadEnvironment,
} from './chartDataExport.js'

afterEach(() => vi.restoreAllMocks())

const bars: Bar[] = [
  { time: 2_000, open: 11, high: 13, low: 10, close: 12, volume: 20 },
  { time: 1_000, open: 9, high: 11, low: 8, close: 10, volume: 10 },
]

describe('chart data CSV export', () => {
  it('serializes valid bars chronologically with ISO UTC timestamps', () => {
    expect(serializeChartDataCsv(bars)).toBe(
      [
        'time,open,high,low,close,volume',
        '1970-01-01T00:00:01.000Z,9,11,8,10,10',
        '1970-01-01T00:00:02.000Z,11,13,10,12,20',
      ].join('\r\n'),
    )
  })

  it('excludes malformed OHLCV rows and retains a header for empty data', () => {
    expect(
      serializeChartDataCsv([
        ...bars,
        { ...bars[0]!, time: 3_000, high: Number.NaN },
        { ...bars[0]!, time: 4_000, volume: -1 },
      ]),
    ).toBe(
      [
        'time,open,high,low,close,volume',
        '1970-01-01T00:00:01.000Z,9,11,8,10,10',
        '1970-01-01T00:00:02.000Z,11,13,10,12,20',
      ].join('\r\n'),
    )
    expect(serializeChartDataCsv([])).toBe('time,open,high,low,close,volume')
  })

  it('sanitizes the symbol and interval in the CSV filename', () => {
    expect(
      createChartDataFilename(
        'BTC/USD',
        '5 min',
        new Date('2026-01-02T03:04:05.006Z'),
      ),
    ).toBe('BTC_USD_5_min_2026-01-02T03-04-05-006Z_data.csv')
  })

  it('downloads CSV bytes and releases the temporary URL', () => {
    const link = document.createElement('a')
    const click = vi.spyOn(link, 'click').mockImplementation(() => {})
    const createObjectURL = vi.fn((_blob: Blob) => 'blob:chart-data')
    const revokeObjectURL = vi.fn()
    const defer = vi.fn((callback: () => void) => callback())
    const environment: ChartDataDownloadEnvironment = {
      document: {
        createElement: vi.fn(() => link),
        body: { appendChild: vi.fn() },
      } as unknown as Document,
      createObjectURL,
      revokeObjectURL,
      defer,
    }

    downloadChartDataCsv(bars, 'DEMO_1h_data.csv', environment)

    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(createObjectURL.mock.calls[0]![0]).toMatchObject({
      type: 'text/csv;charset=utf-8',
    })
    expect(link).toMatchObject({
      href: 'blob:chart-data',
      download: 'DEMO_1h_data.csv',
      hidden: true,
    })
    expect(click).toHaveBeenCalledOnce()
    expect(environment.document.body?.appendChild).toHaveBeenCalledWith(link)
    expect(link.isConnected).toBe(false)
    expect(defer).toHaveBeenCalledOnce()
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:chart-data')
  })

  it('reports unsupported data and download failures', () => {
    expect(() => downloadChartDataCsv([], 'empty.csv', {} as never)).toThrow(
      ChartDataExportError,
    )
    expect(() =>
      downloadChartDataCsv(bars, 'DEMO.csv', {
        document,
        createObjectURL: () => {
          throw new Error('blocked')
        },
        revokeObjectURL: () => {},
        defer: () => {},
      }),
    ).toThrow('Could not download chart data.')
  })
})
