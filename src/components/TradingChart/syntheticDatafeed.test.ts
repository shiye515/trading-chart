import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Bar } from './model.js'
import { createSyntheticDatafeed } from './syntheticDatafeed.js'

const minute = 60_000
const current = Date.UTC(2026, 11, 11, 10, 3)

describe('createSyntheticDatafeed', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: current + 58_000 })
    vi.stubGlobal('fetch', vi.fn())
    vi.stubGlobal('XMLHttpRequest', vi.fn())
    vi.stubGlobal('WebSocket', vi.fn())
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('searches the offline catalog and resolves each unique symbol key', async () => {
    const feed = createSyntheticDatafeed()
    expect(await feed.onReady()).toEqual({ baseInterval: '1m' })
    const results = await feed.searchSymbols('')
    expect(results.map(({ symbol }) => symbol)).toEqual(['DEMO', 'ACME', 'ALT'])
    expect(await feed.searchSymbols(' eMo ')).toEqual([results[0]])
    expect(await feed.searchSymbols('acme')).toEqual([results[1]])
    expect(await feed.searchSymbols('alt')).toEqual([results[2]])
    expect(await feed.searchSymbols('unknown')).toEqual([])
    expect(await feed.resolveSymbol(results[0].symbol)).toEqual({
      ...results[0],
      timezone: 'UTC',
      session: '24x7',
      priceScale: 100,
      minMove: 1,
    })
    await expect(feed.resolveSymbol('unknown')).rejects.toThrow('unknown')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps deterministic per-symbol histories and live subscriptions', async () => {
    vi.setSystemTime(current + 10_000)
    const feed = createSyntheticDatafeed()
    const demo = await feed.resolveSymbol('DEMO')
    const acme = await feed.resolveSymbol('ACME')
    const request = {
      from: current - 3 * minute,
      to: current,
      countBack: 3,
    }
    const demoBars = await feed.getBars(demo, request)
    const acmeBars = await feed.getBars(acme, request)
    expect(demoBars.bars).not.toEqual(acmeBars.bars)
    expect(await feed.getBars(demo, request)).toEqual(demoBars)

    const demoUpdates: Bar[] = []
    const acmeUpdates: Bar[] = []
    feed.subscribeBars(demo, (bar) => demoUpdates.push(bar), 'demo')
    feed.subscribeBars(acme, (bar) => acmeUpdates.push(bar), 'acme')
    expect(vi.getTimerCount()).toBe(1)
    vi.advanceTimersByTime(1000)
    expect(demoUpdates).toHaveLength(1)
    expect(acmeUpdates).toHaveLength(1)
    expect(demoUpdates[0]?.time).toBe(acmeUpdates[0]?.time)
    expect(demoUpdates[0]?.close).not.toBe(acmeUpdates[0]?.close)

    feed.unsubscribeBars('acme')
    vi.advanceTimersByTime(1000)
    expect(acmeUpdates).toHaveLength(1)
    expect(demoUpdates).toHaveLength(2)
    feed.unsubscribeBars('demo')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('backfills short windows and keeps all overlapping completed bars stable', async () => {
    const feed = createSyntheticDatafeed()
    const info = await feed.resolveSymbol('DEMO')
    const from = current - 3 * minute
    const page = await feed.getBars(info, { from, to: current, countBack: 4 })
    expect(page.noData).toBe(false)
    expect(page.bars.map((bar) => bar.time)).toEqual([
      from - minute,
      from,
      from + minute,
      from + 2 * minute,
    ])
    vi.advanceTimersByTime(minute)
    const overlap = await feed.getBars(info, {
      from,
      to: current,
      countBack: 2,
    })
    expect(overlap.bars).toEqual(page.bars.slice(1))
    const fractional = await feed.getBars(info, {
      from: from + 1,
      to: from + minute + 1,
      countBack: 1,
    })
    expect(fractional.bars).toEqual([page.bars[2]])
  })

  it('marks a nonempty final page and stops at the oldest minute', async () => {
    const feed = createSyntheticDatafeed()
    const info = await feed.resolveSymbol('DEMO')
    const first = current - 30 * 24 * 60 * minute
    const page = await feed.getBars(info, {
      from: first,
      to: first + 2 * minute,
      countBack: 3,
    })
    expect(page.noData).toBe(true)
    expect(page.bars.map((bar) => bar.time)).toEqual([first, first + minute])
    expect(
      await feed.getBars(info, { from: 0, to: first, countBack: 1 }),
    ).toEqual({ bars: [], noData: true })
  })

  it('revises the current bar, settles it and starts the next one offline', async () => {
    const feed = createSyntheticDatafeed()
    await feed.onReady()
    const [result] = await feed.searchSymbols('demo')
    const info = await feed.resolveSymbol(result.symbol)
    const request = { from: current, to: current + 2 * minute, countBack: 1 }
    const initial = await feed.getBars(info, request)
    expect(initial.bars).toHaveLength(1)
    const updates: Bar[] = []
    feed.subscribeBars(info, (bar) => updates.push(bar), 'one')
    vi.advanceTimersByTime(1000)
    expect(updates[0].time).toBe(current)
    expect(updates[0].volume).toBeGreaterThan(initial.bars[0].volume)
    expect((await feed.getBars(info, request)).bars).toEqual(updates)
    vi.advanceTimersByTime(1000)
    expect(updates.map((bar) => bar.time)).toEqual([
      current,
      current,
      current + minute,
    ])
    expect(updates[1].close).toBe(updates[2].open)
    expect((await feed.getBars(info, request)).bars).toEqual(updates.slice(1))
    feed.unsubscribeBars('one')
    expect(fetch).not.toHaveBeenCalled()
    expect(XMLHttpRequest).not.toHaveBeenCalled()
    expect(WebSocket).not.toHaveBeenCalled()
  })

  it('shares a timer per instance and releases it after the last unsubscribe', async () => {
    const feed = createSyntheticDatafeed()
    const other = createSyntheticDatafeed()
    const info = await feed.resolveSymbol('DEMO')
    const a = vi.fn()
    const b = vi.fn()
    const c = vi.fn()
    feed.subscribeBars(info, a, 'a')
    feed.subscribeBars(info, b, 'b')
    expect(vi.getTimerCount()).toBe(1)
    other.subscribeBars(info, c, 'a')
    expect(vi.getTimerCount()).toBe(2)
    feed.unsubscribeBars('a')
    vi.advanceTimersByTime(1000)
    expect(a).not.toHaveBeenCalled()
    expect(b).toHaveBeenCalledOnce()
    expect(c).toHaveBeenCalledOnce()
    feed.unsubscribeBars('b')
    expect(vi.getTimerCount()).toBe(1)
    other.unsubscribeBars('a')
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(minute)
    expect(b).toHaveBeenCalledOnce()
    expect(c).toHaveBeenCalledOnce()
  })
})
