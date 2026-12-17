import type { Bar } from './model.js'
import type { PriceScale } from './scale.js'
import {
  resolveTimeZone,
  shortTimeZoneName,
  zonedTimeParts,
} from './timeZones.js'

/** One labelled price level; `major` marks the bolder, rounder levels. */
export interface PriceTick {
  value: number
  major: boolean
}

/** One time axis label anchored to a bar index. */
export interface TimeTick {
  index: number
  label: string
  major: boolean
}

const PRICE_BASE_STEPS = [1, 2, 2.5, 5]
const MAJOR_MULTIPLIER = 5

const MS_PER_MINUTE = 60_000
const MS_PER_DAY = 86_400_000
const MINUTE_STEPS = [1, 2, 5, 10, 15, 30]
const HOUR_STEPS = [1, 2, 3, 4, 6, 12]
const DAY_STEPS = [1, 2, 3, 5, 7, 10, 14]
/** Above this span (in days) the axis switches to month-boundary labels. */
const MONTH_MODE_MIN_SPAN_DAYS = 200
export const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const roundTo = (value: number, digits: number): number => {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

const isMultiple = (value: number, step: number): boolean =>
  Math.abs(value / step - Math.round(value / step)) < 1e-9

/** Chooses a "nice" step producing about `targetCount` labels over the range. */
export function priceStep(
  min: number,
  max: number,
  targetCount: number,
): number {
  if (!(max > min) || targetCount < 1) return 0
  const raw = (max - min) / targetCount
  const power = 10 ** Math.floor(Math.log10(raw))
  for (const base of PRICE_BASE_STEPS) {
    const step = base * power
    if (step >= raw) return step
  }
  return 10 * power
}

function majorStepFor(step: number): number {
  const target = step * MAJOR_MULTIPLIER
  const power = 10 ** Math.floor(Math.log10(target))
  for (const base of [1, 2, 5]) {
    const candidate = base * power
    if (candidate >= target) return candidate
  }
  return 10 * power
}

/** Price levels covering `[min, max]`; every 5th step is marked major. */
export function priceTicks(
  min: number,
  max: number,
  targetCount: number,
): PriceTick[] {
  const step = priceStep(min, max, targetCount)
  if (!(step > 0) || !Number.isFinite(step)) return []
  const majorStep = majorStepFor(step)
  const ticks: PriceTick[] = []
  const first = Math.ceil(min / step)
  const last = Math.floor(max / step)
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last)) return []
  for (let i = first; i <= last; i += 1) {
    const value = step < 1e-9 || step > 1e290 ? i * step : roundTo(i * step, 10)
    ticks.push({ value, major: isMultiple(value, majorStep) })
  }
  return ticks
}

/** Return raw prices so grid lines and labels use the same mapping as bars. */
export function scaleTicks(
  scale: PriceScale,
  targetCount: number,
): PriceTick[] {
  const { domain, range, mode, unproject } = scale
  if (mode !== 'log') {
    return priceTicks(domain.min, domain.max, targetCount).map(
      ({ value, major }) => ({ value: unproject(value), major }),
    )
  }
  if (targetCount < 1) return []
  const span = domain.max - domain.min
  if (span < 0.5) {
    // Use round prices in a narrow window where decades would leave gaps.
    return priceTicks(range.min, range.max, targetCount)
  }
  const spacing = span / targetCount
  const multiples = spacing <= 0.3 ? [1, 2, 5] : spacing <= 0.5 ? [1, 3] : [1]
  const stride = Math.ceil(spacing)
  const ticks: PriceTick[] = []
  for (
    let exponent = Math.floor(domain.min / stride) * stride;
    exponent <= domain.max;
    exponent += stride
  ) {
    for (const multiple of multiples) {
      const value = multiple * unproject(exponent)
      if (value >= range.min && value <= range.max)
        ticks.push({ value, major: multiple === 1 })
    }
  }
  return ticks
}

const monthOf = (time: number, timeZone: string): number =>
  zonedTimeParts(time, timeZone).month
const yearOf = (time: number, timeZone: string): number =>
  zonedTimeParts(time, timeZone).year

const hhmm = (time: number, timeZone: string): string => {
  const parts = zonedTimeParts(time, timeZone)
  return `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`
}

/** Index of the first bar at or after `time`, or `-1` when none exists. */
function firstBarAtOrAfter(
  bars: readonly Bar[],
  time: number,
  lo: number,
  hi: number,
): number {
  let low = lo
  let high = hi
  while (low < high) {
    const mid = (low + high) >> 1
    if (bars[mid].time < time) low = mid + 1
    else high = mid
  }
  return bars[low].time >= time ? low : -1
}

/** Merges two tick lists sorted by index; majors win over minors. */
function mergeTicks(primary: TimeTick[], secondary: TimeTick[]): TimeTick[] {
  const merged: TimeTick[] = []
  const byIndex = new Map<number, TimeTick>()
  for (const tick of primary) byIndex.set(tick.index, tick)
  for (const tick of secondary) {
    const existing = byIndex.get(tick.index)
    if (existing && existing.major) continue
    byIndex.set(tick.index, tick)
  }
  for (const tick of byIndex.values()) merged.push(tick)
  merged.sort((a, b) => a.index - b.index)
  return merged
}

function fixedStepTicks(
  bars: readonly Bar[],
  firstIndex: number,
  lastIndex: number,
  step: number,
  timeZone: string,
): TimeTick[] {
  const ticks: TimeTick[] = []
  let time = Math.ceil(bars[firstIndex].time / step) * step
  while (time <= bars[lastIndex].time) {
    const index = firstBarAtOrAfter(bars, time, firstIndex, lastIndex)
    if (index === -1) break
    const bar = bars[index]
    if (bar.time < time + step) {
      if (step < MS_PER_DAY) {
        ticks.push({ index, label: hhmm(bar.time, timeZone), major: false })
      } else {
        const changed =
          index > 0 &&
          (monthOf(bar.time, timeZone) !==
            monthOf(bars[index - 1].time, timeZone) ||
            yearOf(bar.time, timeZone) !==
              yearOf(bars[index - 1].time, timeZone))
        const parts = zonedTimeParts(bar.time, timeZone)
        ticks.push({
          index,
          label: changed ? parts.monthName : String(parts.day),
          major: changed,
        })
      }
    }
    time += step
  }
  return ticks
}

function monthBoundaryTicks(
  bars: readonly Bar[],
  firstIndex: number,
  lastIndex: number,
  timeZone: string,
): TimeTick[] {
  const ticks: TimeTick[] = []
  let previousMonth = monthOf(bars[firstIndex].time, timeZone)
  for (let i = firstIndex + 1; i <= lastIndex; i += 1) {
    const month = monthOf(bars[i].time, timeZone)
    if (month !== previousMonth) {
      const yearChanged =
        yearOf(bars[i].time, timeZone) !== yearOf(bars[i - 1].time, timeZone)
      ticks.push({
        index: i,
        label: yearChanged
          ? String(yearOf(bars[i].time, timeZone))
          : zonedTimeParts(bars[i].time, timeZone).monthName,
        major: true,
      })
      previousMonth = month
    }
  }
  return ticks
}

/**
 * Time axis labels for the visible bars. Short spans use fixed time steps
 * (HH:mm intraday, day numbers otherwise) and always label month boundaries;
 * long spans label month boundaries only.
 */
export function timeTicks(
  bars: readonly Bar[],
  firstIndex: number,
  lastIndex: number,
  targetCount: number,
  displayTimeZone = 'UTC',
): TimeTick[] {
  if (bars.length === 0 || lastIndex < firstIndex) return []
  const timeZone = resolveTimeZone(displayTimeZone, 'UTC')
  const span = bars[lastIndex].time - bars[firstIndex].time
  const monthBoundaries = monthBoundaryTicks(
    bars,
    firstIndex,
    lastIndex,
    timeZone,
  )
  if (span >= MONTH_MODE_MIN_SPAN_DAYS * MS_PER_DAY)
    return addZoneForDuplicateLabels(monthBoundaries, bars, timeZone)
  const raw = span / Math.max(1, targetCount)
  const candidates = [
    ...MINUTE_STEPS.map((m) => m * MS_PER_MINUTE),
    ...HOUR_STEPS.map((h) => h * 3_600_000),
    ...DAY_STEPS.map((d) => d * MS_PER_DAY),
  ]
  let step = 0
  for (const candidate of candidates) {
    if (candidate >= raw) {
      step = candidate
      break
    }
  }
  if (step === 0)
    return addZoneForDuplicateLabels(monthBoundaries, bars, timeZone)
  return addZoneForDuplicateLabels(
    mergeTicks(
      monthBoundaries,
      fixedStepTicks(bars, firstIndex, lastIndex, step, timeZone),
    ),
    bars,
    timeZone,
  )
}

function addZoneForDuplicateLabels(
  ticks: readonly TimeTick[],
  bars: readonly Bar[],
  timeZone: string,
): TimeTick[] {
  const counts = new Map<string, number>()
  for (const tick of ticks)
    counts.set(tick.label, (counts.get(tick.label) ?? 0) + 1)
  return ticks.map((tick) =>
    (counts.get(tick.label) ?? 0) > 1
      ? {
          ...tick,
          label: `${tick.label} ${shortTimeZoneName(bars[tick.index]!.time, timeZone)}`,
        }
      : tick,
  )
}
