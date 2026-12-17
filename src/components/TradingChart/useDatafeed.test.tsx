import { StrictMode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Datafeed, HistoryResult, SymbolInfo } from './datafeed.js'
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
    act(() => feed.subscribeBars.mock.calls[0][1](bar(1)))
    expect(result.current.bars).toEqual([bar(1)])
    expect(vi.getTimerCount()).toBe(0)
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
    feed.subscribeBars.mockImplementation(() => {
      throw new Error('offline')
    })
    const { result, unmount } = renderHook(() =>
      useDatafeed(feed, 'A', '1m', null),
    )
    await flush()
    expect(result.current.bars).toEqual([bar(0)])
    unmount()
    expect(feed.unsubscribeBars).not.toHaveBeenCalled()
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
