import type { Datafeed, SymbolSearchResult } from './datafeed.js'
import type { Bar } from './model.js'

const SYMBOLS: readonly (SymbolSearchResult & { seed: number })[] = [
  {
    symbol: 'DEMO',
    description: 'Demo',
    exchange: 'Synthetic',
    type: 'synthetic',
    seed: 0,
  },
  {
    symbol: 'ACME',
    description: 'Acme Corp',
    exchange: 'Synthetic',
    type: 'synthetic',
    seed: 1,
  },
  {
    symbol: 'ALT',
    description: 'Alternative',
    exchange: 'Synthetic',
    type: 'synthetic',
    seed: 2,
  },
]
const MINUTE = 60_000
const HISTORY_MINUTES = 30 * 24 * 60

// Use the absolute minute as a seed so pages can be fetched in any order.
function priceInCents(minute: number, seed: number): number {
  const seededMinute = minute + seed * 8_191
  const noise =
    Math.imul(seededMinute ^ (seededMinute >>> 16), 0x45d9f3b) >>> 24
  return (
    30_000 +
    seed * 5_000 +
    Math.round(
      700 * Math.sin(seededMinute / 230) + 180 * Math.sin(seededMinute / 31),
    ) +
    noise
  )
}

function snapshot(minute: number, now: number, seed: number): Bar {
  const time = minute * MINUTE
  const progress = Math.min(1, (now - time) / MINUTE)
  const open = priceInCents(minute, seed)
  const close =
    open + Math.round((priceInCents(minute + 1, seed) - open) * progress)
  const wick = Math.round(40 * progress)
  return {
    time,
    open: open / 100,
    high: (Math.max(open, close) + wick) / 100,
    low: (Math.min(open, close) - wick) / 100,
    close: close / 100,
    volume: 1 + Math.floor((800 + (open % 500)) * progress),
  }
}

/** Offline sample feed with thirty days of history and one-second snapshots. */
export function createSyntheticDatafeed(): Datafeed {
  const subscribers = new Map<
    string,
    { onBar: (bar: Bar) => void; seed: number }
  >()
  let timer: ReturnType<typeof setInterval> | undefined
  let lastMinute: number

  function emit(minute: number, now: number) {
    for (const { onBar, seed } of subscribers.values())
      onBar(snapshot(minute, now, seed))
  }

  function tick() {
    const now = Date.now()
    const minute = Math.floor(now / MINUTE)
    if (minute > lastMinute) emit(lastMinute, now)
    lastMinute = minute
    emit(minute, now)
  }

  return {
    async onReady() {
      return { baseInterval: '1m' }
    },
    async searchSymbols(query) {
      const text = query.trim().toLowerCase()
      return SYMBOLS.filter(({ seed: _seed, ...symbol }) =>
        [symbol.symbol, symbol.description, symbol.exchange].some((value) =>
          value.toLowerCase().includes(text),
        ),
      ).map(({ seed: _seed, ...symbol }) => ({ ...symbol }))
    },
    async resolveSymbol(symbol) {
      const resolved = SYMBOLS.find((candidate) => candidate.symbol === symbol)
      if (!resolved) throw new Error(`Unknown symbol: ${symbol}`)
      const { seed: _seed, ...metadata } = resolved
      return {
        ...metadata,
        timezone: 'UTC',
        session: '24x7',
        priceScale: 100,
        minMove: 1,
      }
    },
    async getBars(info, { from, to, countBack }) {
      const resolved = SYMBOLS.find(
        (candidate) => candidate.symbol === info.symbol,
      )
      if (!resolved) throw new Error(`Unknown symbol: ${info.symbol}`)
      const now = Date.now()
      const current = Math.floor(now / MINUTE)
      const earliest = current - HISTORY_MINUTES
      const end = Math.min(Math.ceil(to / MINUTE), current + 1)
      const start = Math.max(
        earliest,
        Math.min(Math.ceil(from / MINUTE), end - countBack),
      )
      const bars: Bar[] = []
      for (let minute = start; minute < end; minute++) {
        bars.push(snapshot(minute, now, resolved.seed))
      }
      return { bars, noData: start === earliest }
    },
    subscribeBars(info, onBar, subscriberId) {
      const resolved = SYMBOLS.find(
        (candidate) => candidate.symbol === info.symbol,
      )
      if (!resolved) throw new Error(`Unknown symbol: ${info.symbol}`)
      subscribers.set(subscriberId, { onBar, seed: resolved.seed })
      if (timer === undefined) {
        lastMinute = Math.floor(Date.now() / MINUTE)
        timer = setInterval(tick, 1000)
      }
    },
    unsubscribeBars(subscriberId) {
      subscribers.delete(subscriberId)
      if (!subscribers.size && timer !== undefined) {
        clearInterval(timer)
        timer = undefined
      }
    },
  }
}
