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
  DatafeedStreamStatus,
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
  connectionError: string | null
  streamStatus: DatafeedStreamStatus | null
  historyError: string | null
  historyEmpty: boolean
}

interface ComparisonSnapshot extends Snapshot {
  retryStream: () => void
  retryConnection: () => void
  retryHistory: () => void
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
  connectionError: null,
  streamStatus: null,
  historyError: null,
  historyEmpty: false,
}

function createComparisonSnapshotStore() {
  let snapshots: ReadonlyMap<string, ComparisonSnapshot> = new Map()
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  return {
    getSnapshot: () => snapshots,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    set(symbol: string, snapshot: ComparisonSnapshot) {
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
  if (!Array.isArray(page.bars) || typeof page.noData !== 'boolean')
    return false
  if (page.bars.length === 0) return page.noData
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
  visibleBars = DEFAULT_VISIBLE_BARS,
) {
  let active = true
  let subscribed = false
  let id = `chart-${++nextId}`
  let subscriptionGeneration = 0
  let configuration: DatafeedConfiguration | null =
    prepared?.configuration ?? null
  let info: SymbolInfo | null = prepared?.info ?? null
  let loading = true
  let stopped = false
  let connectionError: string | null = null
  let streamStatus: DatafeedStreamStatus | null = null
  let historyError: string | null = null
  let historyEmpty = false
  let target: number | null = null
  let to = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const pending = new Map<number, Bar>()
  let initial = true
  // Retain source minutes so a session-mode switch can rebuild buckets locally.
  let sourceMinutes: Bar[] = []
  let sessionMode = initialSessionMode
  let regularSchedule: ReturnType<typeof parseSession> = null
  let extendedSchedule: ReturnType<typeof parseSession> = null
  // Keep the latest source minute outside the completed summary for revisions.
  let closed: Bar[] = []
  let latest: Bar | undefined
  let bars: Bar[] = []

  function emit() {
    publish({
      configuration,
      info,
      bars,
      loading,
      connectionError,
      streamStatus,
      historyError,
      historyEmpty,
    })
  }

  function updateBars() {
    const latestSummary =
      latest && includeMinute(latest)
        ? aggregateMinutes([latest], interval)
        : []
    bars = latestSummary.length ? join(closed, latestSummary, interval) : closed
  }

  function includeMinute(bar: Bar) {
    const schedule =
      sessionMode === 'regular' ? regularSchedule : extendedSchedule
    return isSessionMinute(bar.time, info?.timezone ?? '', schedule)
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
    historyEmpty = false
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

  function subscribeStream() {
    if (!info) return
    const generation = ++subscriptionGeneration
    const subscriberId = id
    let statusReported = false
    const onStatus = (status: DatafeedStreamStatus) => {
      statusReported = true
      if (!active || generation !== subscriptionGeneration) return
      streamStatus = status
      emit()
    }
    const onBar = (bar: Bar) => {
      if (active && generation === subscriptionGeneration) push(bar)
    }
    try {
      feed.subscribeBars(info, onBar, subscriberId, onStatus)
      subscribed = true
      if (!statusReported) streamStatus = 'connected'
    } catch {
      subscribed = false
      streamStatus = 'disconnected'
    }
    emit()
  }

  function retryStream() {
    if (!active || !info || streamStatus !== 'disconnected') return
    // Invalidate callbacks before stopping the old stream so late events are ignored.
    subscriptionGeneration += 1
    if (subscribed) {
      try {
        feed.unsubscribeBars(id)
      } catch {
        streamStatus = 'disconnected'
        emit()
        return
      }
      subscribed = false
    }
    id = `chart-${++nextId}`
    streamStatus = null
    emit()
    subscribeStream()
  }

  function goal() {
    const missing = Math.max(0, visibleBars - bars.length)
    const first = bars[Math.max(0, bars.length - visibleBars)]?.time
    const start =
      first === undefined
        ? addIntervals(bucketStart(to - 1, interval), interval, 1 - visibleBars)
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
        ? addIntervals(bucketStart(to - 1, interval), interval, 1 - visibleBars)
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
        historyError = null
        if (page.bars.length === 0) {
          stopped = true
          historyEmpty = bars.length === 0
        } else {
          to = page.bars[0]!.time
          stopped = page.noData
          historyEmpty = false
          prepend(page.bars)
        }
      } else {
        stopped = true
        historyError = 'Could not load chart history.'
        historyEmpty = false
      }
    } catch {
      if (!active) return
      stopped = true
      historyError = 'Could not load chart history.'
      historyEmpty = false
    }
    if (initial || (stopped && pending.size)) prepend([])
    if (bars.length > 0) historyEmpty = false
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
      regularSchedule = parseSession(resolved.session)
      extendedSchedule =
        resolved.extendedSession !== undefined
          ? parseSession(resolved.extendedSession)
          : null
    } catch {
      if (active) {
        loading = false
        connectionError = 'Could not connect to chart data.'
        emit()
      }
      return
    }
    connectionError = null
    emit()
    subscribeStream()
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
    retryHistory() {
      if (!active || !info || loading || !historyError) return
      stopped = false
      historyError = null
      void readPage()
    },
    retryStream,
    retryConnection() {
      if (!active || loading || !connectionError) return
      connectionError = null
      loading = true
      emit()
      void connect()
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
  defaultVisibleBars = DEFAULT_VISIBLE_BARS,
): Snapshot & {
  loadMore: () => void
  retryHistory: () => void
  retryConnection: () => void
  retryStream: () => void
} {
  const prepared =
    preparedSymbol &&
    preparedSymbol.feed === feed &&
    preparedSymbol.symbol === symbol
      ? preparedSymbol
      : null
  const key = useMemo(
    () => ({ feed, symbol, interval, prepared, defaultVisibleBars }),
    [feed, symbol, interval, prepared, defaultVisibleBars],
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
      key.defaultVisibleBars,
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
  const retryHistory = useCallback(() => session.current?.retryHistory(), [])
  const retryConnection = useCallback(
    () => session.current?.retryConnection(),
    [],
  )
  const retryStream = useCallback(() => session.current?.retryStream(), [])
  const value =
    snapshot?.key === key ? snapshot.value : { ...empty, loading: !!feed }
  return { ...value, loadMore, retryHistory, retryConnection, retryStream }
}

/** Maintain independent history and live sessions for compared symbols. */
export function useComparisonDatafeeds(
  feed: Datafeed | undefined,
  symbols: readonly string[],
  interval: Interval,
  from: number | null,
  sessionMode: SessionMode = 'regular',
  resetKey = '',
): ReadonlyMap<string, ComparisonSnapshot> {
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
      const session = start(
        feed,
        symbol,
        interval,
        (snapshot) => {
          const activeSession = current.get(symbol)
          if (!activeSession) return
          store.set(symbol, {
            ...snapshot,
            retryStream: activeSession.retryStream,
            retryConnection: activeSession.retryConnection,
            retryHistory: activeSession.retryHistory,
          })
        },
        sessionMode,
        null,
      )
      current.set(symbol, session)
      store.set(symbol, {
        ...empty,
        loading: true,
        retryStream: session.retryStream,
        retryConnection: session.retryConnection,
        retryHistory: session.retryHistory,
      })
    }
    for (const session of current.values()) {
      session.setSessionMode(sessionMode)
      session.cover(from)
    }
  }, [feed, from, interval, resetKey, sessionMode, store, uniqueSymbols])

  return useMemo(() => {
    const result = new Map<string, ComparisonSnapshot>()
    for (const symbol of uniqueSymbols)
      result.set(
        symbol,
        snapshots.get(symbol) ?? {
          ...empty,
          loading: Boolean(feed),
          retryStream: () => {},
          retryConnection: () => {},
          retryHistory: () => {},
        },
      )
    return result
  }, [feed, snapshots, uniqueSymbols])
}
