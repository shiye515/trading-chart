import { useEffect, useMemo, useRef, useState } from 'react'
import type {
  ChartMark,
  Datafeed,
  DatafeedConfiguration,
  MarkRequest,
  SymbolInfo,
  TimescaleMark,
} from './datafeed.js'
import type { Interval } from './intervals.js'

export interface MarkWindow {
  from: number
  to: number
}

export interface MarksSnapshot {
  chartMarks: readonly ChartMark[]
  timescaleMarks: readonly TimescaleMark[]
}

const EMPTY_MARKS: MarksSnapshot = { chartMarks: [], timescaleMarks: [] }
const MARK_REQUEST_DEBOUNCE_MS = 120
const TIMESCALE_SHAPES = new Set(['circle', 'square', 'diamond', 'triangle'])

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null
}

function isTextLines(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((line) => typeof line === 'string')
}

function isShortLabel(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const length = [...value].length
  return length > 0 && length <= 2
}

function normalizeChartMarks(
  value: unknown,
  request: MarkRequest,
): ChartMark[] {
  if (!Array.isArray(value)) return []
  const ids = new Set<string>()
  const countByTime = new Map<number, number>()
  const marks: ChartMark[] = []
  for (const raw of value) {
    const mark = record(raw)
    if (
      !mark ||
      typeof mark.id !== 'string' ||
      !mark.id.trim() ||
      ids.has(mark.id) ||
      !Number.isSafeInteger(mark.time) ||
      (mark.time as number) < request.from ||
      (mark.time as number) >= request.to ||
      !isShortLabel(mark.label) ||
      typeof mark.color !== 'string' ||
      !mark.color.trim() ||
      !isTextLines(mark.text)
    )
      continue
    const count = countByTime.get(mark.time as number) ?? 0
    if (count >= 10) continue
    ids.add(mark.id)
    countByTime.set(mark.time as number, count + 1)
    marks.push({
      id: mark.id,
      time: mark.time as number,
      label: mark.label,
      color: mark.color,
      text: [...mark.text],
    })
  }
  return marks
}

function normalizeTimescaleMarks(
  value: unknown,
  request: MarkRequest,
): TimescaleMark[] {
  if (!Array.isArray(value)) return []
  const ids = new Set<string>()
  const marks: TimescaleMark[] = []
  for (const raw of value) {
    const mark = record(raw)
    if (
      !mark ||
      typeof mark.id !== 'string' ||
      !mark.id.trim() ||
      ids.has(mark.id) ||
      !Number.isSafeInteger(mark.time) ||
      (mark.time as number) < request.from ||
      (mark.time as number) >= request.to ||
      !isShortLabel(mark.label) ||
      typeof mark.color !== 'string' ||
      !mark.color.trim() ||
      typeof mark.shape !== 'string' ||
      !TIMESCALE_SHAPES.has(mark.shape) ||
      !isTextLines(mark.tooltip)
    )
      continue
    ids.add(mark.id)
    marks.push({
      id: mark.id,
      time: mark.time as number,
      label: mark.label,
      color: mark.color,
      shape: mark.shape as TimescaleMark['shape'],
      tooltip: [...mark.tooltip],
    })
  }
  return marks
}

function makeRequest(
  window: MarkWindow | null,
  interval: Interval,
): MarkRequest | null {
  if (!window || !Number.isFinite(window.from) || !Number.isFinite(window.to))
    return null
  const from = Math.floor(window.from)
  const to = Math.max(from + 1, Math.ceil(window.to))
  return { from, to, interval }
}

/** Fetches opt-in event marks for a settled visible UTC time window. */
export function useMarks(
  feed: Datafeed | undefined,
  info: SymbolInfo | null,
  configuration: DatafeedConfiguration | null,
  interval: Interval,
  visibleWindow: MarkWindow | null,
): MarksSnapshot {
  const windowFrom = visibleWindow?.from
  const windowTo = visibleWindow?.to
  const request = useMemo(
    () =>
      windowFrom === undefined || windowTo === undefined
        ? null
        : makeRequest({ from: windowFrom, to: windowTo }, interval),
    [interval, windowFrom, windowTo],
  )
  const supportsChartMarks = configuration?.supportsMarks === true
  const supportsTimescaleMarks = configuration?.supportsTimescaleMarks === true
  const chartMethod =
    supportsChartMarks && typeof feed?.getMarks === 'function'
      ? feed.getMarks
      : undefined
  const timescaleMethod =
    supportsTimescaleMarks && typeof feed?.getTimescaleMarks === 'function'
      ? feed.getTimescaleMarks
      : undefined
  const canRequest =
    !!feed && !!info && !!request && !!(chartMethod || timescaleMethod)
  const key = useMemo(
    () => ({
      feed,
      info,
      interval,
      request,
      supportsChartMarks,
      supportsTimescaleMarks,
    }),
    [feed, info, interval, request, supportsChartMarks, supportsTimescaleMarks],
  )
  const [snapshot, setSnapshot] = useState<{
    key: typeof key
    value: MarksSnapshot
  } | null>(null)
  const generation = useRef(0)

  useEffect(() => {
    if (!canRequest || !feed || !info || !request) return

    const currentGeneration = ++generation.current
    let active = true
    const timer = setTimeout(() => {
      const requests = Promise.all([
        chartMethod
          ? Promise.resolve()
              .then(() => chartMethod.call(feed, info, request))
              .catch(() => [] as readonly ChartMark[])
          : Promise.resolve([] as readonly ChartMark[]),
        timescaleMethod
          ? Promise.resolve()
              .then(() => timescaleMethod.call(feed, info, request))
              .catch(() => [] as readonly TimescaleMark[])
          : Promise.resolve([] as readonly TimescaleMark[]),
      ])
      void requests.then(([chartMarks, timescaleMarks]) => {
        if (!active || generation.current !== currentGeneration) return
        setSnapshot({
          key,
          value: {
            chartMarks: normalizeChartMarks(chartMarks, request),
            timescaleMarks: normalizeTimescaleMarks(timescaleMarks, request),
          },
        })
      })
    }, MARK_REQUEST_DEBOUNCE_MS)

    return () => {
      active = false
      generation.current += 1
      clearTimeout(timer)
    }
  }, [canRequest, chartMethod, feed, info, key, request, timescaleMethod])

  return canRequest && snapshot?.key === key ? snapshot.value : EMPTY_MARKS
}
