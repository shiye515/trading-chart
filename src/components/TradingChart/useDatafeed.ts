import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { aggregateMinutes, bucketStart, isValidMinute } from './aggregation.js'
import type {
  Datafeed,
  DatafeedConfiguration,
  HistoryResult,
  SymbolInfo,
} from './datafeed.js'
import { addIntervals, type Interval } from './intervals.js'
import type { Bar } from './model.js'
import { isSessionMinute, parseSession, type SessionMode } from './sessions.js'

export const DEFAULT_VISIBLE_BARS = 650
const PAGE_MINUTES = 10_080
const MINUTE = 60_000
let nextId = 0

interface Snapshot {
  bars: readonly Bar[]
  configuration: DatafeedConfiguration | null
  info: SymbolInfo | null
  loading: boolean
}

/** Resolved feed metadata prepared before an atomic layout source switch. */
export interface PreparedFeedSymbol {
  feed: Datafeed
  symbol: string
  info: SymbolInfo
  configuration: DatafeedConfiguration
}

const empty: Snapshot = {
  bars: [],
  configuration: null,
  info: null,
  loading: false,
}

function createComparisonSnapshotStore() {
  let snapshots: ReadonlyMap<string, Snapshot> = new Map()
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  return {
    getSnapshot: () => snapshots,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    set(symbol: string, snapshot: Snapshot) {
      const next = new Map(snapshots)
      next.set(symbol, snapshot)
      snapshots = next
      notify()
    },
    remove(symbol: string) {
      if (!snapshots.has(symbol)) return
      const next = new Map(snapshots)
      next.delete(symbol)
      snapshots = next
      notify()
    },
    clear() {
      if (snapshots.size === 0) return
      snapshots = new Map()
      notify()
    },
  }
}

function validPage(page: HistoryResult, to: number) {
  if (
    !Array.isArray(page.bars) ||
    !page.bars.length ||
    typeof page.noData !== 'boolean'
  )
    return false
  let previous = -Infinity
  for (const bar of page.bars) {
    if (!isValidMinute(bar) || bar.time <= previous || bar.time >= to)
      return false
    previous = bar.time
  }
  return true
}

/** Join summaries at a page boundary, sharing unchanged buckets with the previous render. */
function join(left: Bar[], right: Bar[], interval: Interval) {
  const a = left.at(-1)
  const b = right[0]
  if (a && b && a.time === b.time) {
    return left
      .slice(0, -1)
      .concat(aggregateMinutes([a, b], interval), right.slice(1))
  }
  return left.concat(right)
}

function mergeMinutes(left: readonly Bar[], right: readonly Bar[]): Bar[] {
  const byTime = new Map<number, Bar>()
  for (const bar of left) byTime.set(bar.time, bar)
  for (const bar of right) byTime.set(bar.time, bar)
  return [...byTime.values()].sort((a, b) => a.time - b.time)
}

function start(
  feed: Datafeed,
  symbol: string,
  interval: Interval,
  publish: (value: Snapshot) => void,
  initialSessionMode: SessionMode,
  prepared: PreparedFeedSymbol | null,
) {
  let active = true
  let subscribed = false
  const id = `chart-${++nextId}`
  let configuration: DatafeedConfiguration | null =
    prepared?.configuration ?? null
  let info: SymbolInfo | null = prepared?.info ?? null
  let loading = true
  let stopped = false
  let target: number | null = null
  let to = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const pending = new Map<number, Bar>()
  let initial = true
  // Retain source minutes so a session-mode switch can rebuild buckets locally.
  let sourceMinutes: Bar[] = []
  let sessionMode = initialSessionMode
  let sessionSchedule: ReturnType<typeof parseSession> = info
    ? parseSession(info.session)
    : null
  // Keep the latest source minute outside the completed summary for revisions.
  let closed: Bar[] = []
  let latest: Bar | undefined
  let bars: Bar[] = []

  function emit() {
    publish({ configuration, info, bars, loading })
  }

  function updateBars() {
    const latestSummary =
      latest && includeMinute(latest)
        ? aggregateMinutes([latest], interval)
        : []
    bars = latestSummary.length ? join(closed, latestSummary, interval) : closed
  }

  function includeMinute(bar: Bar) {
    return (
      sessionMode === 'extended' ||
      isSessionMinute(bar.time, info?.timezone ?? '', sessionSchedule)
    )
  }

  function rebuildClosed() {
    const completed = latest
      ? sourceMinutes.filter((bar) => bar.time !== latest!.time)
      : sourceMinutes
    closed = aggregateMinutes(completed.filter(includeMinute), interval)
    updateBars()
  }

  function push(bar: Bar) {
    if (!active || !isValidMinute(bar) || (latest && bar.time < latest.time))
      return
    if (!initial && latest && latest.time < bar.time && includeMinute(latest))
      closed = join(closed, aggregateMinutes([latest], interval), interval)
    latest = { ...bar }
    if (initial) pending.set(bar.time, latest)
    else {
      sourceMinutes = mergeMinutes(sourceMinutes, [latest])
      updateBars()
      emit()
    }
  }

  function prepend(page: readonly Bar[]) {
    // Keep early pushes below this page's lower bound for the next page.
    if (pending.size) {
      const merged = page.filter((bar) => !pending.has(bar.time))
      for (const [time, bar] of pending) {
        if (stopped || time >= to) {
          merged.push(bar)
          pending.delete(time)
        }
      }
      page = merged.sort((a, b) => a.time - b.time)
    }
    if (initial) {
      initial = false
      const last = page.at(-1)
      latest = last && { ...last }
      sourceMinutes = page.map((bar) => ({ ...bar }))
    } else {
      sourceMinutes = mergeMinutes(page, sourceMinutes)
      latest = sourceMinutes.at(-1)
    }
    rebuildClosed()
  }

  function goal() {
    const missing = Math.max(0, DEFAULT_VISIBLE_BARS - bars.length)
    const first = bars[Math.max(0, bars.length - DEFAULT_VISIBLE_BARS)]?.time
    const start =
      first === undefined
        ? addIntervals(
            bucketStart(to - 1, interval),
            interval,
            1 - DEFAULT_VISIBLE_BARS,
          )
        : addIntervals(first, interval, -missing)
    return target === null
      ? start
      : Math.min(start, bucketStart(target, interval))
  }

  async function readPage(manual = false) {
    if (!active || !info || stopped) return
    const from = Math.max(
      to - PAGE_MINUTES * MINUTE,
      manual
        ? addIntervals(
            bucketStart(to - 1, interval),
            interval,
            1 - DEFAULT_VISIBLE_BARS,
          )
        : goal(),
    )
    if (from >= to) {
      if (loading) {
        loading = false
        emit()
      }
      return
    }
    if (!loading) {
      loading = true
      emit()
    }
    try {
      const page = await feed.getBars(info, {
        from,
        to,
        countBack: (to - from) / MINUTE,
      })
      if (!active) return
      if (validPage(page, to)) {
        to = page.bars[0]!.time
        stopped = page.noData
        prepend(page.bars)
      } else stopped = true
    } catch {
      if (!active) return
      stopped = true
    }
    if (initial || (stopped && pending.size)) prepend([])
    loading = !stopped && to > goal()
    emit()
    // Yield between pages even when the provider resolves synchronously.
    if (loading) timer = setTimeout(() => void readPage(), 0)
  }

  async function connect() {
    try {
      let config: DatafeedConfiguration
      let resolved: SymbolInfo
      if (prepared && prepared.feed === feed && prepared.symbol === symbol) {
        config = prepared.configuration
        resolved = prepared.info
      } else {
        config = await feed.onReady()
        if (!active) return
        resolved = await feed.resolveSymbol(symbol)
      }
      if (!active) return
      if (config.baseInterval !== '1m')
        throw new Error('Unsupported base interval')
      configuration = config
      info = resolved
      sessionSchedule = parseSession(resolved.session)
    } catch {
      if (active) publish(empty)
      return
    }
    emit()
    try {
      feed.subscribeBars(info, push, id)
      subscribed = true
    } catch {
      // A disconnected stream does not prevent browsing history.
    }
    to = (Math.floor(Date.now() / MINUTE) + 1) * MINUTE
    void readPage()
  }
  void connect()
  return {
    cover(from: number | null) {
      target = from
      if (!loading && from !== null) void readPage()
    },
    setSessionMode(mode: SessionMode) {
      if (sessionMode === mode) return
      sessionMode = mode
      rebuildClosed()
      emit()
    },
    loadMore() {
      if (!loading) void readPage(true)
    },
    dispose() {
      active = false
      clearTimeout(timer)
      if (subscribed) feed.unsubscribeBars(id)
    },
  }
}

export function useDatafeed(
  feed: Datafeed | undefined,
  symbol: string,
  interval: Interval,
  from: number | null,
  sessionMode: SessionMode = 'regular',
  preparedSymbol: PreparedFeedSymbol | null = null,
): Snapshot & { loadMore: () => void } {
  const prepared =
    preparedSymbol &&
    preparedSymbol.feed === feed &&
    preparedSymbol.symbol === symbol
      ? preparedSymbol
      : null
  const key = useMemo(
    () => ({ feed, symbol, interval, prepared }),
    [feed, symbol, interval, prepared],
  )
  const session = useRef<ReturnType<typeof start> | null>(null)
  const initialSessionMode = useRef(sessionMode)
  const [snapshot, setSnapshot] = useState<{
    key: typeof key
    value: Snapshot
  } | null>(null)
  if (snapshot && snapshot.key !== key) setSnapshot(null)
  useEffect(() => {
    if (!key.feed) return
    const current = start(
      key.feed,
      key.symbol,
      key.interval,
      (value) => setSnapshot({ key, value }),
      initialSessionMode.current,
      key.prepared,
    )
    session.current = current
    return () => {
      session.current = null
      current.dispose()
    }
  }, [key])
  useEffect(() => {
    session.current?.setSessionMode(sessionMode)
  }, [key, sessionMode])
  useEffect(() => {
    session.current?.cover(from)
  }, [key, from])
  const loadMore = useCallback(() => session.current?.loadMore(), [])
  const value =
    snapshot?.key === key ? snapshot.value : { ...empty, loading: !!feed }
  return { ...value, loadMore }
}

/** Maintain independent history and live sessions for compared symbols. */
export function useComparisonDatafeeds(
  feed: Datafeed | undefined,
  symbols: readonly string[],
  interval: Interval,
  from: number | null,
  sessionMode: SessionMode = 'regular',
  resetKey = '',
): ReadonlyMap<string, Snapshot> {
  const uniqueSymbols = useMemo(
    () => [...new Set(symbols.filter(Boolean))],
    [symbols],
  )
  const [store] = useState(createComparisonSnapshotStore)
  const snapshots = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  )
  const sessions = useRef(new Map<string, ReturnType<typeof start>>())

  useEffect(() => {
    const current = sessions.current
    return () => {
      for (const session of current.values()) session.dispose()
      current.clear()
      store.clear()
    }
  }, [feed, interval, resetKey, store])

  useEffect(() => {
    const current = sessions.current
    const wanted = new Set(feed ? uniqueSymbols : [])
    for (const [symbol, session] of current) {
      if (wanted.has(symbol)) continue
      session.dispose()
      current.delete(symbol)
      store.remove(symbol)
    }
    if (!feed) return

    for (const symbol of wanted) {
      if (current.has(symbol)) continue
      current.set(
        symbol,
        start(
          feed,
          symbol,
          interval,
          (snapshot) => store.set(symbol, snapshot),
          sessionMode,
          null,
        ),
      )
    }
    for (const session of current.values()) {
      session.setSessionMode(sessionMode)
      session.cover(from)
    }
  }, [feed, from, interval, resetKey, sessionMode, store, uniqueSymbols])

  return useMemo(() => {
    const result = new Map<string, Snapshot>()
    for (const symbol of uniqueSymbols)
      result.set(
        symbol,
        snapshots.get(symbol) ?? { ...empty, loading: Boolean(feed) },
      )
    return result
  }, [feed, snapshots, uniqueSymbols])
}
