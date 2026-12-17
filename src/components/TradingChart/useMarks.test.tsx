import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  ChartMark,
  Datafeed,
  DatafeedConfiguration,
  MarkRequest,
  SymbolInfo,
  TimescaleMark,
} from './datafeed.js'
import type { Interval } from './intervals.js'
import { useMarks, type MarkWindow } from './useMarks.js'

afterEach(cleanup)

const info: SymbolInfo = {
  symbol: 'DEMO',
  description: 'Demo',
  exchange: 'EX',
  type: 'stock',
  timezone: 'UTC',
  session: '24x7',
  priceScale: 100,
  minMove: 1,
}
const firstWindow: MarkWindow = {
  from: Date.UTC(2026, 11, 15),
  to: Date.UTC(2026, 11, 15) + 300_000,
}

function mark(id: string, time: number): ChartMark {
  return {
    id,
    time,
    label: 'E',
    color: '#f0a000',
    text: ['Quarterly earnings'],
  }
}

function timescaleMark(id: string, time: number): TimescaleMark {
  return {
    id,
    time,
    label: 'D',
    color: '#2962ff',
    shape: 'diamond',
    tooltip: ['Cash dividend'],
  }
}

function feedFor(
  getMarks: Datafeed['getMarks'],
  getTimescaleMarks: Datafeed['getTimescaleMarks'],
): Datafeed {
  return {
    async onReady() {
      return { baseInterval: '1m' }
    },
    async searchSymbols() {
      return []
    },
    async resolveSymbol() {
      return info
    },
    async getBars() {
      return { bars: [], noData: true }
    },
    subscribeBars() {},
    unsubscribeBars() {},
    getMarks,
    getTimescaleMarks,
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

describe('useMarks', () => {
  it('requests only enabled marks and enforces half-open ranges and bar caps', async () => {
    const chartMarks = Array.from({ length: 12 }, (_, index) =>
      mark(`event-${index}`, firstWindow.from),
    ).concat(mark('at-end', firstWindow.to))
    const getMarks = vi.fn(
      async (_symbol: SymbolInfo, _request: MarkRequest) => chartMarks,
    )
    const getTimescaleMarks = vi.fn(
      async (_symbol: SymbolInfo, _request: MarkRequest) => [
        timescaleMark('within', firstWindow.from + 1),
        timescaleMark('at-end', firstWindow.to),
      ],
    )
    const feed = feedFor(getMarks, getTimescaleMarks)
    const configuration: DatafeedConfiguration = {
      baseInterval: '1m',
      supportsMarks: true,
      supportsTimescaleMarks: false,
    }
    const { result } = renderHook(() =>
      useMarks(feed, info, configuration, '5m', firstWindow),
    )

    await waitFor(() => expect(getMarks).toHaveBeenCalledOnce())
    await waitFor(() => expect(result.current.chartMarks).toHaveLength(10))
    expect(getMarks).toHaveBeenCalledWith(info, {
      from: firstWindow.from,
      to: firstWindow.to,
      interval: '5m' satisfies Interval,
    })
    expect(result.current.chartMarks.at(-1)?.id).toBe('event-9')
    expect(getTimescaleMarks).not.toHaveBeenCalled()
  })

  it('requests timescale marks independently and filters the exclusive end', async () => {
    const getMarks = vi.fn(
      async (_symbol: SymbolInfo, _request: MarkRequest) => [
        mark('bar', firstWindow.from),
      ],
    )
    const getTimescaleMarks = vi.fn(
      async (_symbol: SymbolInfo, _request: MarkRequest) => [
        timescaleMark('inside', firstWindow.to - 1),
        timescaleMark('outside', firstWindow.to),
      ],
    )
    const feed = feedFor(getMarks, getTimescaleMarks)
    const configuration: DatafeedConfiguration = {
      baseInterval: '1m',
      supportsTimescaleMarks: true,
    }
    const { result } = renderHook(() =>
      useMarks(feed, info, configuration, '1m', firstWindow),
    )
    await waitFor(() => expect(getTimescaleMarks).toHaveBeenCalledOnce())
    await waitFor(() => expect(result.current.timescaleMarks).toHaveLength(1))
    expect(result.current.timescaleMarks[0]?.id).toBe('inside')
    expect(getMarks).not.toHaveBeenCalled()
    expect(getTimescaleMarks).toHaveBeenCalledOnce()
  })

  it('keeps timescale marks when the chart-mark request fails', async () => {
    const getMarks = vi.fn(async () => {
      throw new Error('marks unavailable')
    })
    const getTimescaleMarks = vi.fn(
      async (_symbol: SymbolInfo, _request: MarkRequest) => [
        timescaleMark('event', firstWindow.from),
      ],
    )
    const feed = feedFor(getMarks, getTimescaleMarks)
    const configuration: DatafeedConfiguration = {
      baseInterval: '1m',
      supportsMarks: true,
      supportsTimescaleMarks: true,
    }
    const { result } = renderHook(() =>
      useMarks(feed, info, configuration, '1m', firstWindow),
    )
    await waitFor(() => expect(getTimescaleMarks).toHaveBeenCalledOnce())
    await waitFor(() => expect(result.current.timescaleMarks).toHaveLength(1))
    expect(result.current.chartMarks).toEqual([])
  })

  it('ignores an older range result after the visible window changes', async () => {
    const old = deferred<readonly ChartMark[]>()
    const current = deferred<readonly ChartMark[]>()
    const getMarks = vi.fn((_symbol: SymbolInfo, request: MarkRequest) =>
      request.from === firstWindow.from ? old.promise : current.promise,
    )
    const configuration: DatafeedConfiguration = {
      baseInterval: '1m',
      supportsMarks: true,
    }
    const feed = feedFor(getMarks, undefined)
    const { result, rerender } = renderHook(
      ({ window }: { window: MarkWindow }) =>
        useMarks(feed, info, configuration, '1m', window),
      { initialProps: { window: firstWindow } },
    )
    await waitFor(() => expect(getMarks).toHaveBeenCalledOnce())
    const nextWindow = { from: firstWindow.to, to: firstWindow.to + 300_000 }
    rerender({ window: nextWindow })
    await waitFor(() => expect(getMarks).toHaveBeenCalledTimes(2))
    await act(async () => current.resolve([mark('current', nextWindow.from)]))
    await waitFor(() =>
      expect(result.current.chartMarks[0]?.id).toBe('current'),
    )
    await act(async () => old.resolve([mark('stale', firstWindow.from)]))
    expect(result.current.chartMarks.map(({ id }) => id)).toEqual(['current'])
  })

  it('does not call optional methods when no support flag is enabled', async () => {
    const getMarks = vi.fn(
      async (_symbol: SymbolInfo, _request: MarkRequest) => [
        mark('event', firstWindow.from),
      ],
    )
    const getTimescaleMarks = vi.fn()
    const { result } = renderHook(() =>
      useMarks(
        feedFor(getMarks, getTimescaleMarks),
        info,
        { baseInterval: '1m' },
        '1m',
        firstWindow,
      ),
    )
    expect(result.current).toEqual({ chartMarks: [], timescaleMarks: [] })
    await act(async () => new Promise((resolve) => setTimeout(resolve, 150)))
    expect(getMarks).not.toHaveBeenCalled()
    expect(getTimescaleMarks).not.toHaveBeenCalled()
  })

  it('does not refetch when only display properties change', async () => {
    const getMarks = vi.fn(
      async (_symbol: SymbolInfo, _request: MarkRequest) => [
        mark('event', firstWindow.from),
      ],
    )
    const feed = feedFor(getMarks, undefined)
    const configuration: DatafeedConfiguration = {
      baseInterval: '1m',
      supportsMarks: true,
    }
    const { rerender } = renderHook(
      ({
        theme,
        style,
        priceMode,
        displayTimeZone,
      }: {
        theme: string
        style: string
        priceMode: string
        displayTimeZone: string
      }) => {
        useMarks(feed, info, configuration, '1m', firstWindow)
        return { theme, style, priceMode, displayTimeZone }
      },
      {
        initialProps: {
          theme: 'light',
          style: 'candles',
          priceMode: 'regular',
          displayTimeZone: 'UTC',
        },
      },
    )
    await waitFor(() => expect(getMarks).toHaveBeenCalledOnce())
    rerender({
      theme: 'dark',
      style: 'line',
      priceMode: 'log',
      displayTimeZone: 'Asia/Tokyo',
    })
    await act(async () => new Promise((resolve) => setTimeout(resolve, 150)))
    expect(getMarks).toHaveBeenCalledOnce()
  })
})
