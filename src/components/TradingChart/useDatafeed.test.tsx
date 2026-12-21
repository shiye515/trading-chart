import { StrictMode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  Datafeed,
  DatafeedConfiguration,
  DatafeedStreamStatus,
  HistoryResult,
  SymbolInfo,
} from './datafeed.js'
import type { Interval } from './intervals.js'
import type { Bar } from './model.js'
import type { SessionMode } from './sessions.js'
import {
  useComparisonDatafeeds,
  useDatafeed,
  type PreparedFeedSymbol,
} from './useDatafeed.js'

const minute = 60_000
const now = Date.UTC(2026, 2, 1, 10, 4)
const info: SymbolInfo = {
  symbol: 'A',
  description: 'Alpha',
  exchange: 'EX',
  type: 'stock',
  timezone: 'UTC',
  session: '24x7',
  priceScale: 100,
  minMove: 1,
}
function bar(offset: number, value = 1): Bar {
  return {
    time: now + offset * minute,
    open: value,
    high: value,
    low: value,
    close: value,
    volume: value,
  }
}
function deferred<T>() {
  let resolve!: (result: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}
function source() {
  return {
    onReady: vi
      .fn<Datafeed['onReady']>()
      .mockResolvedValue({ baseInterval: '1m' }),
    searchSymbols: vi.fn<Datafeed['searchSymbols']>(),
    resolveSymbol: vi.fn<Datafeed['resolveSymbol']>().mockResolvedValue(info),
    getBars: vi
      .fn<Datafeed['getBars']>()
      .mockResolvedValue({ bars: [bar(0)], noData: true }),
    subscribeBars: vi.fn<Datafeed['subscribeBars']>(),
    unsubscribeBars: vi.fn<Datafeed['unsubscribeBars']>(),
  }
}
const flush = () => act(async () => {})

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now + 1234)
})
afterEach(() => {
  vi.useRealTimers()
})

describe('history windows', () => {
  it('requests the configured history depth and takes available bars when history ends first', async () => {
    const feed = source()
    const available = Array.from({ length: 11 }, (_, index) => bar(index - 10))
    feed.getBars.mockResolvedValue({ bars: available, noData: true })
    const { result } = renderHook(() =>
      useDatafeed(feed, 'A', '1m', null, 'regular', null, 900),
    )
    await flush()
    expect(feed.getBars).toHaveBeenCalledWith(info, {
      from: now - 899 * minute,
      to: now + minute,
      countBack: 900,
    })
    expect(result.current.bars).toHaveLength(11)
    expect(result.current.loading).toBe(false)
  })

  it('uses the configured bar count for the next left-edge page', async () => {
    const feed = source()
    const initial = Array.from({ length: 900 }, (_, index) => bar(index - 899))
    feed.getBars
      .mockResolvedValueOnce({ bars: initial, noData: false })
      .mockResolvedValueOnce({ bars: [bar(-900)], noData: true })
    const { result } = renderHook(() =>
      useDatafeed(feed, 'A', '1m', null, 'regular', null, 900),
    )
    await flush()
    expect(result.current.bars).toHaveLength(900)
    act(() => result.current.loadMore())
    await flush()
    expect(feed.getBars).toHaveBeenCalledTimes(2)
    expect(feed.getBars.mock.calls[1]![1].countBack).toBe(900)
    expect(feed.getBars.mock.calls[1]![1].to).toBe(initial[0]!.time)
    expect(result.current.bars).toHaveLength(901)
  })

  it('completes the oldest visible bucket and caps each page at one week', async () => {
    const feed = source()
    feed.getBars.mockImplementation(async (_, { from, countBack }) => ({
      bars: Array.from({ length: countBack }, (_, i) =>
        bar((from - now) / minute + i),
      ),
      noData: false,
    }))
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1h', null))
    await flush()
    expect(feed.getBars).toHaveBeenCalledWith(info, {
      to: now + minute,
      from: now - 10079 * minute,
      countBack: 10080,
    })
    expect(result.current.loading).toBe(true)
    await act(() => vi.runAllTimersAsync())
    expect(feed.getBars).toHaveBeenCalledTimes(4)
    expect(result.current.loading).toBe(false)
    expect(result.current.bars).toHaveLength(650)
    expect(result.current.bars[0].volume).toBe(60)
    expect(result.current.bars.at(-1)?.volume).toBe(5)
  })

  it('publishes the resolved onReady configuration for optional capabilities', async () => {
    const feed = source()
    const configuration = {
      baseInterval: '1m' as const,
      supportsMarks: true,
      supportsTimescaleMarks: true,
    }
    feed.onReady.mockResolvedValue(configuration)
    feed.getBars.mockResolvedValue({ bars: [bar(0)], noData: true })
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.configuration).toEqual(configuration)
    expect(feed.onReady).toHaveBeenCalledOnce()
  })

  it('extends the requested range without restarting and deduplicates in-flight pages', async () => {
    const feed = source()
    const page = deferred<HistoryResult>()
    feed.getBars
      .mockResolvedValueOnce({
        bars: Array.from({ length: 650 }, (_, i) => bar(i - 649)),
        noData: false,
      })
      .mockReturnValueOnce(page.promise)
    const { result, rerender } = renderHook(
      (from: number | null) => useDatafeed(feed, 'A', '1m', from),
      { initialProps: null as number | null },
    )
    await flush()
    expect(result.current.loading).toBe(false)
    rerender(now - 1440 * minute)
    expect(feed.getBars).toHaveBeenLastCalledWith(info, {
      to: now - 649 * minute,
      from: now - 1440 * minute,
      countBack: 791,
    })
    rerender(now - 1500 * minute)
    act(() => {
      result.current.loadMore()
      result.current.loadMore()
      feed.subscribeBars.mock.calls[0][1](bar(1))
    })
    expect(feed.getBars).toHaveBeenCalledTimes(2)
    await act(async () => {
      page.resolve({ bars: [bar(-1440)], noData: false })
    })
    await act(() => vi.runAllTimersAsync())
    expect(feed.getBars).toHaveBeenLastCalledWith(info, {
      to: now - 1440 * minute,
      from: now - 1500 * minute,
      countBack: 60,
    })
    expect(feed.subscribeBars).toHaveBeenCalledOnce()
    expect(result.current.bars.at(-1)).toEqual(bar(1))
    expect(result.current.bars[0]).toEqual(bar(-1440))
    expect(result.current.loading).toBe(false)
  })

  it('loads one additional page at the left edge and respects a nonempty final page', async () => {
    const feed = source()
    feed.getBars
      .mockResolvedValueOnce({
        bars: Array.from({ length: 650 }, (_, i) => bar(i - 649)),
        noData: false,
      })
      .mockResolvedValueOnce({ bars: [bar(-650)], noData: true })
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    await act(async () => {
      result.current.loadMore()
      result.current.loadMore()
    })
    act(() => result.current.loadMore())
    expect(feed.getBars).toHaveBeenCalledTimes(2)
    expect(feed.getBars.mock.calls[1][1].to).toBe(bar(-649).time)
    expect(result.current.bars[0]).toEqual(bar(-650))
  })

  it.each(
    [
      [],
      [bar(-1), bar(-2)],
      [bar(0), bar(0)],
      [bar(1)],
      [bar(-1), bar(0, NaN)],
      [{ ...bar(0), time: now + 1 }],
    ].map((bars) => ({ bars })),
  )('rejects a whole malformed or empty page ($bars)', async ({ bars }) => {
    const feed = source()
    feed.getBars.mockResolvedValue({ bars, noData: false })
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.bars).toEqual([])
    expect(result.current.loading).toBe(false)
    expect(result.current.historyError).toBe('Could not load chart history.')
    expect(result.current.historyEmpty).toBe(false)
    act(() => feed.subscribeBars.mock.calls[0][1](bar(1)))
    expect(result.current.bars).toEqual([bar(1)])
    expect(result.current.historyError).toBe('Could not load chart history.')
    expect(result.current.historyEmpty).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('accepts an empty terminal page and clears its empty state when live data arrives', async () => {
    const feed = source()
    feed.getBars.mockResolvedValue({ bars: [], noData: true })
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.bars).toEqual([])
    expect(result.current.loading).toBe(false)
    expect(result.current.historyError).toBeNull()
    expect(result.current.historyEmpty).toBe(true)
    expect(vi.getTimerCount()).toBe(0)

    act(() => feed.subscribeBars.mock.calls[0][1](bar(0)))
    expect(result.current.bars).toEqual([bar(0)])
    expect(result.current.historyEmpty).toBe(false)
  })

  it('keeps existing bars when an older terminal page is empty', async () => {
    const feed = source()
    const initialBars = Array.from({ length: 650 }, (_, index) =>
      bar(index - 649),
    )
    feed.getBars
      .mockResolvedValueOnce({ bars: initialBars, noData: false })
      .mockResolvedValueOnce({ bars: [], noData: true })
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    act(() => result.current.loadMore())
    await flush()
    expect(result.current.bars).toHaveLength(650)
    expect(result.current.historyError).toBeNull()
    expect(result.current.historyEmpty).toBe(false)
    expect(feed.getBars).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('publishes an initial history error and clears it after a manual retry succeeds', async () => {
    const feed = source()
    feed.getBars
      .mockRejectedValueOnce(new Error('provider details are not exposed'))
      .mockResolvedValueOnce({ bars: [bar(0)], noData: true })
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.historyError).toBe('Could not load chart history.')
    expect(result.current.bars).toEqual([])
    expect(result.current.loading).toBe(false)
    expect(feed.getBars).toHaveBeenCalledOnce()

    await act(async () => {
      result.current.retryHistory()
      await flush()
    })
    expect(result.current.historyError).toBeNull()
    expect(result.current.bars).toEqual([bar(0)])
    expect(feed.getBars).toHaveBeenCalledTimes(2)
  })

  it('preserves loaded bars and exposes invalid later-page errors without retrying automatically', async () => {
    const feed = source()
    const initialBars = Array.from({ length: 650 }, (_, index) =>
      bar(index - 649),
    )
    feed.getBars
      .mockResolvedValueOnce({ bars: initialBars, noData: false })
      .mockResolvedValueOnce({ bars: [], noData: false })
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.bars).toHaveLength(650)
    act(() => result.current.loadMore())
    await flush()
    expect(result.current.historyError).toBe('Could not load chart history.')
    expect(result.current.bars).toHaveLength(650)
    expect(feed.getBars).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps the retry error available when a manual retry fails again', async () => {
    const feed = source()
    feed.getBars
      .mockRejectedValueOnce(new Error('first failure'))
      .mockRejectedValueOnce(new Error('second failure'))
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.historyError).toBe('Could not load chart history.')
    await act(async () => {
      result.current.retryHistory()
      await flush()
    })
    expect(result.current.historyError).toBe('Could not load chart history.')
    expect(result.current.bars).toEqual([])
    expect(feed.getBars).toHaveBeenCalledTimes(2)
  })
})

describe('connection setup', () => {
  it('surfaces onReady failure and starts history/subscription after a successful retry', async () => {
    const feed = source()
    feed.onReady
      .mockRejectedValueOnce(new Error('provider details are not exposed'))
      .mockResolvedValueOnce({ baseInterval: '1m' })
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.connectionError).toBe(
      'Could not connect to chart data.',
    )
    expect(feed.resolveSymbol).not.toHaveBeenCalled()
    expect(feed.getBars).not.toHaveBeenCalled()
    expect(feed.subscribeBars).not.toHaveBeenCalled()

    await act(async () => {
      result.current.retryConnection()
      await flush()
    })
    expect(result.current.connectionError).toBeNull()
    expect(feed.onReady).toHaveBeenCalledTimes(2)
    expect(feed.resolveSymbol).toHaveBeenCalledOnce()
    expect(feed.getBars).toHaveBeenCalledOnce()
    expect(feed.subscribeBars).toHaveBeenCalledOnce()
  })

  it('keeps resolveSymbol and unsupported base-interval failures retryable', async () => {
    const feed = source()
    feed.resolveSymbol
      .mockRejectedValueOnce(new Error('symbol unavailable'))
      .mockRejectedValueOnce(new Error('still unavailable'))
    const { result, unmount } = renderHook(() =>
      useDatafeed(feed, 'A', '1m', null),
    )
    await flush()
    expect(result.current.connectionError).toBe(
      'Could not connect to chart data.',
    )
    expect(feed.getBars).not.toHaveBeenCalled()
    expect(feed.subscribeBars).not.toHaveBeenCalled()
    await act(async () => {
      result.current.retryConnection()
      await flush()
    })
    expect(result.current.connectionError).toBe(
      'Could not connect to chart data.',
    )
    expect(feed.resolveSymbol).toHaveBeenCalledTimes(2)
    expect(feed.getBars).not.toHaveBeenCalled()
    unmount()

    const badIntervalFeed = source()
    badIntervalFeed.onReady.mockResolvedValue({
      baseInterval: '5m',
    } as unknown as DatafeedConfiguration)
    const badInterval = renderHook(() =>
      useDatafeed(badIntervalFeed, 'A', '1m', null),
    )
    await flush()
    expect(badInterval.result.current.connectionError).toBe(
      'Could not connect to chart data.',
    )
    expect(badIntervalFeed.resolveSymbol).toHaveBeenCalledOnce()
    expect(badIntervalFeed.getBars).not.toHaveBeenCalled()
    expect(badIntervalFeed.subscribeBars).not.toHaveBeenCalled()
    badInterval.unmount()
  })
})

describe('stream status', () => {
  it('treats a successful legacy subscription as connected', async () => {
    const feed = source()
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.streamStatus).toBe('connected')
  })

  it('retries a disconnected stream with a new id and ignores stale events without refetching history', async () => {
    const feed = source()
    feed.getBars.mockResolvedValue({ bars: [bar(0)], noData: true })
    const statusCallbacks: Array<(status: DatafeedStreamStatus) => void> = []
    const barCallbacks: Array<(next: Bar) => void> = []
    const subscriberIds: string[] = []
    feed.subscribeBars.mockImplementation(
      (_, onBar, subscriberId, onStatus) => {
        subscriberIds.push(subscriberId)
        barCallbacks.push(onBar)
        if (onStatus) statusCallbacks.push(onStatus)
        if (subscriberIds.length === 2) onStatus?.('connected')
      },
    )
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.streamStatus).toBe('connected')
    expect(result.current.bars).toEqual([bar(0)])

    act(() => statusCallbacks[0]!('disconnected'))
    expect(result.current.streamStatus).toBe('disconnected')
    act(() => result.current.retryStream())
    expect(subscriberIds).toHaveLength(2)
    expect(subscriberIds[1]).not.toBe(subscriberIds[0])
    expect(feed.unsubscribeBars).toHaveBeenCalledExactlyOnceWith(
      subscriberIds[0],
    )
    expect(feed.getBars).toHaveBeenCalledOnce()
    expect(result.current.streamStatus).toBe('connected')
    expect(result.current.bars).toEqual([bar(0)])

    act(() => {
      statusCallbacks[0]!('disconnected')
      barCallbacks[0]!(bar(1))
    })
    expect(result.current.streamStatus).toBe('connected')
    expect(result.current.bars).toEqual([bar(0)])
    act(() => statusCallbacks[1]!('disconnected'))
    expect(result.current.streamStatus).toBe('disconnected')
  })

  it('exposes independent retry actions for comparison sessions', async () => {
    const feed = source()
    feed.resolveSymbol.mockImplementation(async (symbol) => ({
      ...info,
      symbol,
    }))
    feed.getBars.mockResolvedValue({ bars: [bar(0)], noData: true })
    const subscriptions = new Map<
      string,
      Array<{
        id: string
        onBar: (next: Bar) => void
        onStatus: (status: DatafeedStreamStatus) => void
      }>
    >()
    feed.subscribeBars.mockImplementation((resolved, onBar, id, onStatus) => {
      if (!onStatus) throw new Error('status callback is required')
      const items = subscriptions.get(resolved.symbol) ?? []
      items.push({ id, onBar, onStatus })
      subscriptions.set(resolved.symbol, items)
      onStatus('connected')
    })
    const { result } = renderHook(() =>
      useComparisonDatafeeds(feed, ['A', 'B'], '1m', null),
    )
    await flush()
    expect(result.current.get('A')?.streamStatus).toBe('connected')
    expect(result.current.get('B')?.streamStatus).toBe('connected')
    expect(feed.getBars).toHaveBeenCalledTimes(2)

    const oldA = subscriptions.get('A')![0]!
    act(() => oldA.onStatus('disconnected'))
    expect(result.current.get('A')?.streamStatus).toBe('disconnected')
    expect(result.current.get('B')?.streamStatus).toBe('connected')
    act(() => result.current.get('A')?.retryStream())
    const newA = subscriptions.get('A')![1]!
    expect(newA.id).not.toBe(oldA.id)
    expect(feed.unsubscribeBars).toHaveBeenCalledExactlyOnceWith(oldA.id)
    expect(feed.getBars).toHaveBeenCalledTimes(2)
    expect(result.current.get('A')?.streamStatus).toBe('connected')
    expect(result.current.get('A')?.bars).toEqual([bar(0)])
    expect(result.current.get('B')?.streamStatus).toBe('connected')

    act(() => {
      oldA.onStatus('disconnected')
      oldA.onBar(bar(1))
    })
    expect(result.current.get('A')?.streamStatus).toBe('connected')
    expect(result.current.get('A')?.bars).toEqual([bar(0)])
    expect(result.current.get('B')?.bars).toEqual([bar(0)])
  })
})

describe('comparison error retries', () => {
  it('retries connection setup only for the failed comparison symbol', async () => {
    const feed = source()
    let failA = true
    feed.resolveSymbol.mockImplementation(async (symbol) => {
      if (symbol === 'A' && failA) {
        failA = false
        throw new Error('temporary resolution failure')
      }
      return { ...info, symbol }
    })
    const subscribedSymbols: string[] = []
    feed.subscribeBars.mockImplementation((resolved, _onBar, _id, onStatus) => {
      subscribedSymbols.push(resolved.symbol)
      onStatus?.('connected')
    })
    const { result } = renderHook(() =>
      useComparisonDatafeeds(feed, ['A', 'B'], '1m', null),
    )
    await flush()
    expect(result.current.get('A')?.connectionError).toBe(
      'Could not connect to chart data.',
    )
    expect(result.current.get('A')?.info).toBeNull()
    expect(result.current.get('B')?.connectionError).toBeNull()
    expect(
      feed.getBars.mock.calls.filter(([resolved]) => resolved.symbol === 'A'),
    ).toHaveLength(0)
    expect(
      feed.getBars.mock.calls.filter(([resolved]) => resolved.symbol === 'B'),
    ).toHaveLength(1)

    act(() => result.current.get('A')?.retryConnection())
    await flush()
    expect(result.current.get('A')?.connectionError).toBeNull()
    expect(result.current.get('A')?.info?.symbol).toBe('A')
    expect(
      feed.resolveSymbol.mock.calls.filter(([symbol]) => symbol === 'A'),
    ).toHaveLength(2)
    expect(
      feed.resolveSymbol.mock.calls.filter(([symbol]) => symbol === 'B'),
    ).toHaveLength(1)
    expect(
      feed.getBars.mock.calls.filter(([resolved]) => resolved.symbol === 'A'),
    ).toHaveLength(1)
    expect(
      feed.getBars.mock.calls.filter(([resolved]) => resolved.symbol === 'B'),
    ).toHaveLength(1)
    expect(subscribedSymbols.sort()).toEqual(['A', 'B'])
  })

  it('retries failed history without re-resolving or re-subscribing', async () => {
    const feed = source()
    let failAHistory = true
    feed.resolveSymbol.mockImplementation(async (symbol) => ({
      ...info,
      symbol,
    }))
    feed.getBars.mockImplementation(async (resolved) => {
      if (resolved.symbol === 'A' && failAHistory) {
        failAHistory = false
        throw new Error('temporary history failure')
      }
      return { bars: [bar(0)], noData: true }
    })
    const subscribedSymbols: string[] = []
    feed.subscribeBars.mockImplementation((resolved, _onBar, _id, onStatus) => {
      subscribedSymbols.push(resolved.symbol)
      onStatus?.('connected')
    })
    const { result } = renderHook(() =>
      useComparisonDatafeeds(feed, ['A', 'B'], '1m', null),
    )
    await flush()
    expect(result.current.get('A')?.historyError).toBe(
      'Could not load chart history.',
    )
    expect(result.current.get('A')?.bars).toEqual([])
    expect(result.current.get('B')?.bars).toEqual([bar(0)])

    act(() => result.current.get('A')?.retryHistory())
    await flush()
    expect(result.current.get('A')?.historyError).toBeNull()
    expect(result.current.get('A')?.bars).toEqual([bar(0)])
    expect(
      feed.resolveSymbol.mock.calls.filter(([symbol]) => symbol === 'A'),
    ).toHaveLength(1)
    expect(
      feed.getBars.mock.calls.filter(([resolved]) => resolved.symbol === 'A'),
    ).toHaveLength(2)
    expect(
      feed.getBars.mock.calls.filter(([resolved]) => resolved.symbol === 'B'),
    ).toHaveLength(1)
    expect(subscribedSymbols).toEqual(['A', 'B'])
  })
})

describe('session filtering', () => {
  it('filters source minutes before UTC aggregation and toggles without a new request', async () => {
    const feed = source()
    const marketInfo = { ...info, session: '1000-1100:1' }
    const minutes = [bar(-5, 5), bar(-4, 4), bar(-1, 3), bar(0, 2)]
    feed.resolveSymbol.mockResolvedValue(marketInfo)
    feed.getBars.mockResolvedValue({ bars: minutes, noData: true })
    const { result, rerender } = renderHook(
      (mode: SessionMode) => useDatafeed(feed, 'A', '5m', null, mode),
      { initialProps: 'regular' as SessionMode },
    )
    await flush()
    expect(result.current.bars).toEqual([
      { time: now - 4 * minute, open: 4, high: 4, low: 2, close: 2, volume: 9 },
    ])
    expect(feed.getBars).toHaveBeenCalledOnce()
    expect(feed.subscribeBars).toHaveBeenCalledOnce()

    rerender('extended')
    await flush()
    expect(result.current.bars).toEqual([
      { time: now - 9 * minute, open: 5, high: 5, low: 5, close: 5, volume: 5 },
      { time: now - 4 * minute, open: 4, high: 4, low: 2, close: 2, volume: 9 },
    ])
    expect(feed.getBars).toHaveBeenCalledOnce()
    expect(feed.subscribeBars).toHaveBeenCalledOnce()

    rerender('regular')
    await flush()
    expect(result.current.bars).toHaveLength(1)
    expect(feed.getBars).toHaveBeenCalledOnce()
  })

  it('filters a New York regular session using exchange-local time', async () => {
    const feed = source()
    const marketInfo = {
      ...info,
      timezone: 'America/New_York',
      session: '0930-1600:23456',
    }
    const marketBar = (time: string, close: number): Bar => ({
      time: Date.parse(time),
      open: close,
      high: close,
      low: close,
      close,
      volume: 1,
    })
    feed.resolveSymbol.mockResolvedValue(marketInfo)
    feed.getBars.mockResolvedValue({
      bars: [
        marketBar('2026-01-05T14:29:00Z', 5),
        marketBar('2026-01-05T14:30:00Z', 10),
        marketBar('2026-01-05T14:31:00Z', 12),
        marketBar('2026-01-05T20:59:00Z', 20),
        marketBar('2026-01-05T21:00:00Z', 25),
      ],
      noData: true,
    })
    const { result } = renderHook(() =>
      useDatafeed(feed, 'A', '1m', null, 'regular'),
    )
    await flush()
    expect(result.current.bars.map((item) => item.close)).toEqual([10, 12, 20])
  })

  it('filters Extended minutes by the exchange extended schedule and rebuilds locally', async () => {
    const feed = source()
    const marketInfo = {
      ...info,
      session: '1000-1100:1',
      extendedSession: '0900-1200:1',
    }
    const minutes = [bar(-66, 6), bar(-64, 5), bar(-5, 4), bar(-4, 3)]
    feed.resolveSymbol.mockResolvedValue(marketInfo)
    feed.getBars.mockResolvedValue({ bars: minutes, noData: true })
    const { result, rerender } = renderHook(
      (mode: SessionMode) => useDatafeed(feed, 'A', '5m', null, mode),
      { initialProps: 'regular' as SessionMode },
    )
    await flush()
    expect(result.current.bars).toEqual([
      { time: now - 4 * minute, open: 3, high: 3, low: 3, close: 3, volume: 3 },
    ])

    rerender('extended')
    await flush()
    expect(result.current.bars).toEqual([
      {
        time: now - 64 * minute,
        open: 5,
        high: 5,
        low: 5,
        close: 5,
        volume: 5,
      },
      { time: now - 9 * minute, open: 4, high: 4, low: 4, close: 4, volume: 4 },
      { time: now - 4 * minute, open: 3, high: 3, low: 3, close: 3, volume: 3 },
    ])
    expect(feed.getBars).toHaveBeenCalledOnce()
    expect(feed.subscribeBars).toHaveBeenCalledOnce()

    rerender('regular')
    await flush()
    expect(result.current.bars).toEqual([
      { time: now - 4 * minute, open: 3, high: 3, low: 3, close: 3, volume: 3 },
    ])
    expect(feed.getBars).toHaveBeenCalledOnce()
    expect(feed.subscribeBars).toHaveBeenCalledOnce()
  })

  it.each(['invalid-session', '24x7'] as const)(
    'falls back to all returned minutes for extendedSession=%s',
    async (extendedSession) => {
      const feed = source()
      feed.resolveSymbol.mockResolvedValue({
        ...info,
        session: '1000-1100:1',
        extendedSession,
      })
      feed.getBars.mockResolvedValue({
        bars: [bar(-66, 6), bar(-4, 3)],
        noData: true,
      })
      const { result } = renderHook(() =>
        useDatafeed(feed, 'A', '5m', null, 'extended'),
      )
      await flush()
      expect(result.current.bars).toEqual([
        {
          time: now - 69 * minute,
          open: 6,
          high: 6,
          low: 6,
          close: 6,
          volume: 6,
        },
        {
          time: now - 4 * minute,
          open: 3,
          high: 3,
          low: 3,
          close: 3,
          volume: 3,
        },
      ])
    },
  )

  it('filters Extended schedule in the exchange timezone', async () => {
    const feed = source()
    feed.resolveSymbol.mockResolvedValue({
      ...info,
      timezone: 'America/New_York',
      session: '0930-1600:23456',
      extendedSession: '0400-0600:1',
    })
    feed.getBars.mockResolvedValue({
      bars: [bar(-65, 5), bar(-64, 10), bar(0, 15)],
      noData: true,
    })
    const { result } = renderHook(() =>
      useDatafeed(feed, 'A', '1m', null, 'extended'),
    )
    await flush()
    expect(result.current.bars.map((item) => item.close)).toEqual([10, 15])
  })
})

describe('stream ownership', () => {
  it.each(['onReady', 'resolveSymbol'] as const)(
    'does not start a stream after %s fails',
    async (method) => {
      const feed = source()
      feed[method].mockRejectedValue(new Error('offline'))
      const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
      await flush()
      expect(result.current).toMatchObject({
        info: null,
        bars: [],
        loading: false,
      })
      expect(feed.getBars).not.toHaveBeenCalled()
      expect(feed.subscribeBars).not.toHaveBeenCalled()
    },
  )

  it('shows history even if subscribing throws', async () => {
    const feed = source()
    let attempts = 0
    feed.subscribeBars.mockImplementation(() => {
      attempts += 1
      if (attempts === 1) throw new Error('offline')
    })
    const { result, unmount } = renderHook(() =>
      useDatafeed(feed, 'A', '1m', null),
    )
    await flush()
    expect(result.current.bars).toEqual([bar(0)])
    expect(result.current.streamStatus).toBe('disconnected')
    expect(feed.getBars).toHaveBeenCalledOnce()
    act(() => result.current.retryStream())
    expect(feed.subscribeBars).toHaveBeenCalledTimes(2)
    expect(feed.getBars).toHaveBeenCalledOnce()
    expect(result.current.streamStatus).toBe('connected')
    unmount()
    expect(feed.unsubscribeBars).toHaveBeenCalledOnce()
  })

  it('flushes buffered snapshots after a rejected history request', async () => {
    const feed = source()
    feed.subscribeBars.mockImplementation((_, push) => push(bar(0)))
    feed.getBars.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useDatafeed(feed, 'A', '1m', null))
    await flush()
    expect(result.current.bars).toEqual([bar(0)])
    expect(result.current.loading).toBe(false)
  })

  it('merges stream revisions, overlapping history and a cross-page bucket without double counting', async () => {
    const feed = source()
    const page = deferred<HistoryResult>()
    feed.getBars
      .mockReturnValueOnce(page.promise)
      .mockResolvedValueOnce({ bars: [bar(-3, 90)], noData: true })
    const { result } = renderHook(() => useDatafeed(feed, 'A', '5m', null))
    await flush()
    const push = feed.subscribeBars.mock.calls[0][1]
    const snapshot = bar(0, 6)
    push(bar(-3, 4))
    push(bar(-1, 3))
    push(snapshot)
    snapshot.volume = 100
    await act(async () => {
      page.resolve({
        bars: [bar(-2, 1), bar(-1, 100), bar(0, 100)],
        noData: false,
      })
    })
    expect(result.current.bars[0]).toMatchObject({
      volume: 10,
      high: 6,
      close: 6,
    })
    act(() => {
      push(bar(0, 2))
      push(bar(-1, 50))
      push(bar(1, NaN))
    })
    await act(() => vi.runAllTimersAsync())
    expect(result.current.bars).toEqual([
      {
        time: now - 4 * minute,
        open: 4,
        high: 4,
        low: 1,
        close: 2,
        volume: 10,
      },
    ])
    act(() => {
      push(bar(1, 5))
      push(bar(2, 8))
      push(bar(2, 3))
    })
    expect(result.current.bars[1]).toEqual({
      ...bar(1, 5),
      low: 3,
      close: 3,
      volume: 8,
    })
  })

  it('ignores stale resolution, history, failures and pushes after A/B/A and source changes', async () => {
    const feed = source()
    const page = deferred<HistoryResult>()
    const lookup = deferred<SymbolInfo>()
    const failure = deferred<SymbolInfo>()
    feed.getBars.mockReturnValueOnce(page.promise)
    feed.resolveSymbol
      .mockResolvedValueOnce(info)
      .mockReturnValueOnce(lookup.promise)
      .mockReturnValueOnce(failure.promise)
    const { result, rerender } = renderHook(
      ({
        symbol,
        interval,
        source,
      }: {
        symbol: string
        interval: Interval
        source?: Datafeed
      }) => useDatafeed(source, symbol, interval, null),
      {
        initialProps: {
          symbol: 'A',
          interval: '1m' as Interval,
          source: feed as Datafeed | undefined,
        },
      },
    )
    await flush()
    const [, oldPush, id] = feed.subscribeBars.mock.calls[0]
    rerender({ symbol: 'B', interval: '1m', source: feed })
    expect(result.current.info).toBeNull()
    await flush()
    rerender({ symbol: 'A', interval: '1m', source: feed })
    await flush()
    rerender({ symbol: 'A', interval: '5m', source: feed })
    await flush()
    await act(async () => {
      lookup.resolve({ ...info, symbol: 'B' })
      page.resolve({ bars: [bar(0, 90)], noData: false })
      failure.reject(new Error())
      oldPush(bar(1, 90))
    })
    expect(result.current.info).toBe(info)
    expect(result.current.bars).toEqual([{ ...bar(0), time: now - 4 * minute }])
    expect(feed.subscribeBars).toHaveBeenCalledTimes(2)
    expect(feed.unsubscribeBars).toHaveBeenCalledExactlyOnceWith(id)
    rerender({ symbol: 'A', interval: '5m', source: undefined })
    expect(result.current).toMatchObject({
      info: null,
      bars: [],
      loading: false,
    })
    expect(feed.unsubscribeBars).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('uses a pre-resolved layout symbol without repeating feed resolution', async () => {
    const feed = source()
    const configuration = { baseInterval: '1m' as const }
    const resolved = { ...info, symbol: 'B', description: 'Beta' }
    const prepared: PreparedFeedSymbol = {
      feed,
      symbol: 'B',
      info: resolved,
      configuration,
    }
    feed.getBars.mockResolvedValue({ bars: [bar(0)], noData: true })
    const { result } = renderHook(() =>
      useDatafeed(feed, 'B', '1m', null, 'regular', prepared),
    )
    await flush()
    expect(feed.onReady).not.toHaveBeenCalled()
    expect(feed.resolveSymbol).not.toHaveBeenCalled()
    expect(feed.subscribeBars).toHaveBeenCalledWith(
      resolved,
      expect.any(Function),
      expect.any(String),
      expect.any(Function),
    )
    expect(result.current).toMatchObject({ configuration, info: resolved })
  })

  it('cleans up only the owning subscription and scheduled pages under StrictMode', async () => {
    const feed = source()
    feed.getBars.mockResolvedValue({ bars: [bar(0)], noData: false })
    const mount = () =>
      renderHook(() => useDatafeed(feed, 'A', '1m', null), {
        wrapper: StrictMode,
      })
    const a = mount()
    const b = mount()
    await flush()
    expect(feed.subscribeBars).toHaveBeenCalledTimes(2)
    const [[, , first], [, push, second]] = feed.subscribeBars.mock.calls
    expect(first).not.toBe(second)
    a.unmount()
    expect(feed.unsubscribeBars).toHaveBeenCalledExactlyOnceWith(first)
    act(() => push(bar(1)))
    expect(b.result.current.bars.at(-1)).toEqual(bar(1))
    b.unmount()
    expect(feed.unsubscribeBars.mock.calls).toEqual([[first], [second]])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps comparison sessions independent when a symbol is removed', async () => {
    const feed = source()
    feed.resolveSymbol.mockImplementation(async (symbol) => ({
      ...info,
      symbol,
      description: symbol,
    }))
    feed.getBars.mockImplementation(async (resolved) => ({
      bars: [bar(0, resolved.symbol === 'A' ? 100 : 50)],
      noData: true,
    }))
    const { result, rerender, unmount } = renderHook(
      ({ symbols, interval, sessionMode }) =>
        useComparisonDatafeeds(feed, symbols, interval, null, sessionMode),
      {
        initialProps: {
          symbols: ['A', 'B'],
          interval: '1m' as Interval,
          sessionMode: 'regular' as SessionMode,
        },
      },
    )
    await flush()

    expect([...result.current.keys()]).toEqual(['A', 'B'])
    expect(result.current.get('A')?.info?.symbol).toBe('A')
    expect(result.current.get('A')?.bars[0]?.close).toBe(100)
    expect(result.current.get('B')?.info?.symbol).toBe('B')
    expect(result.current.get('B')?.bars[0]?.close).toBe(50)
    expect(feed.resolveSymbol.mock.calls.map(([symbol]) => symbol)).toEqual([
      'A',
      'B',
    ])
    expect(feed.subscribeBars).toHaveBeenCalledTimes(2)
    const ids = feed.subscribeBars.mock.calls.map(([, , id]) => id)
    expect(new Set(ids).size).toBe(2)

    rerender({
      symbols: ['B'],
      interval: '1m',
      sessionMode: 'regular',
    })
    await flush()
    expect(result.current.has('A')).toBe(false)
    expect(result.current.get('B')?.info?.symbol).toBe('B')
    expect(feed.unsubscribeBars).toHaveBeenCalledExactlyOnceWith(ids[0])
    expect(feed.unsubscribeBars).not.toHaveBeenCalledWith(ids[1])
    expect(feed.subscribeBars).toHaveBeenCalledTimes(2)

    unmount()
    expect(feed.unsubscribeBars.mock.calls).toEqual([[ids[0]], [ids[1]]])
  })

  it('restarts on interval changes, updates sessions in place, and isolates failures', async () => {
    const feed = source()
    feed.resolveSymbol.mockImplementation(async (symbol) => {
      if (symbol === 'BAD') throw new Error('unknown symbol')
      return {
        ...info,
        symbol,
        description: symbol,
        session: '0900-1700:1234567',
      }
    })
    feed.getBars.mockResolvedValue({ bars: [bar(0, 100)], noData: true })
    const { result, rerender, unmount } = renderHook(
      ({ interval, sessionMode }) =>
        useComparisonDatafeeds(
          feed,
          ['GOOD', 'BAD'],
          interval,
          null,
          sessionMode,
        ),
      {
        initialProps: {
          interval: '1m' as Interval,
          sessionMode: 'regular' as SessionMode,
        },
      },
    )
    await flush()
    expect(result.current.get('GOOD')?.info?.symbol).toBe('GOOD')
    expect(result.current.get('GOOD')?.bars).toHaveLength(1)
    expect(result.current.get('BAD')).toMatchObject({
      info: null,
      bars: [],
      loading: false,
    })
    expect(feed.subscribeBars).toHaveBeenCalledOnce()
    const firstId = feed.subscribeBars.mock.calls[0]![2]

    rerender({ interval: '5m', sessionMode: 'regular' })
    await flush()
    expect(feed.unsubscribeBars).toHaveBeenCalledExactlyOnceWith(firstId)
    expect(feed.subscribeBars).toHaveBeenCalledTimes(2)
    const secondId = feed.subscribeBars.mock.calls[1]![2]

    rerender({ interval: '5m', sessionMode: 'extended' })
    await flush()
    expect(feed.subscribeBars).toHaveBeenCalledTimes(2)
    expect(feed.unsubscribeBars).toHaveBeenCalledTimes(1)
    unmount()
    expect(feed.unsubscribeBars.mock.calls).toEqual([[firstId], [secondId]])
  })
})
