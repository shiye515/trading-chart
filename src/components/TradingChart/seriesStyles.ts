import type { Bar } from './model.js'
import { priceRangeOf } from './scale.js'

export const CHART_STYLES = [
  { id: 'bars', label: 'Bars' },
  { id: 'candles', label: 'Candles' },
  { id: 'hollowCandles', label: 'Hollow candles' },
  { id: 'hlcBars', label: 'HLC bars' },
  { id: 'line', label: 'Line' },
  { id: 'lineWithMarkers', label: 'Line with markers' },
  { id: 'stepLine', label: 'Step line' },
  { id: 'area', label: 'Area' },
  { id: 'hlcArea', label: 'HLC area' },
  { id: 'baseline', label: 'Baseline' },
  { id: 'columns', label: 'Columns' },
  { id: 'highLow', label: 'High-low' },
  { id: 'heikinAshi', label: 'Heikin Ashi' },
  { id: 'lineBreak', label: 'Line Break' },
  { id: 'renko', label: 'Renko' },
  { id: 'kagi', label: 'Kagi' },
  { id: 'pointAndFigure', label: 'Point & Figure' },
  { id: 'range', label: 'Range' },
] as const

export type ChartStyle = (typeof CHART_STYLES)[number]['id']

export type KagiDirection = -1 | 0 | 1
export type KagiWeight = 'thin' | 'thick'

export interface KagiPathPoint {
  time: number
  sourceIndex: number
  price: number
  direction: KagiDirection
  weight: KagiWeight
}

export type PointAndFigureDirection = 'X' | 'O'

export interface PointAndFigureColumn {
  direction: PointAndFigureDirection
  startLevel: number
  endLevel: number
  sourceTime: number
  volume: number
}

export interface PointAndFigureSeries {
  anchor: number | null
  boxSize: number | null
  columns: PointAndFigureColumn[]
  bars: Bar[]
}

/** Calculate over the entire history so scrolling cannot change a candle. */
export function heikinAshi(bars: readonly Bar[]): Bar[] {
  const result: Bar[] = []
  for (const bar of bars) {
    const previous = result.at(-1) ?? bar
    const open = (previous.open + previous.close) / 2
    const close = (bar.open + bar.high + bar.low + bar.close) / 4
    result.push({
      ...bar,
      open,
      close,
      high: Math.max(bar.high, open, close),
      low: Math.min(bar.low, open, close),
    })
  }
  return result
}

/** Derive three-line-break bodies while preserving every source time slot. */
export function lineBreak(bars: readonly Bar[], reversalLines = 3): Bar[] {
  const lineCount =
    Number.isInteger(reversalLines) && reversalLines > 0 ? reversalLines : 3
  const fallbackClose =
    bars.find((bar) => Number.isFinite(bar.open) && Number.isFinite(bar.close))
      ?.close ?? 0
  const output: Bar[] = []
  const lineCloses: number[] = []
  let lastClose: number | null = null
  let direction: -1 | 0 | 1 = 0
  let pendingVolume = 0
  const hiddenSlot = (bar: Bar, close: number): Bar => ({
    ...bar,
    open: close,
    high: close,
    low: close,
    close,
    volume: 0,
  })

  for (const bar of bars) {
    const valid =
      Number.isFinite(bar.open) &&
      Number.isFinite(bar.close) &&
      Number.isFinite(bar.volume) &&
      bar.volume >= 0
    if (!valid) {
      output.push(hiddenSlot(bar, lastClose ?? fallbackClose))
      continue
    }

    if (lastClose === null) {
      const open = bar.open
      const close = bar.close
      output.push({
        ...bar,
        open,
        close,
        high: Math.max(open, close),
        low: Math.min(open, close),
      })
      lastClose = close
      lineCloses.push(close)
      direction = close > open ? 1 : close < open ? -1 : 0
      continue
    }

    const nextVolume = pendingVolume + bar.volume
    pendingVolume = Number.isFinite(nextVolume) ? nextVolume : Number.MAX_VALUE
    const recent = lineCloses.slice(-lineCount)
    let nextDirection: -1 | 0 | 1 = 0
    if (direction === 0) {
      if (bar.close > lastClose) nextDirection = 1
      else if (bar.close < lastClose) nextDirection = -1
    } else if (direction > 0) {
      if (bar.close > lastClose) nextDirection = 1
      else if (recent.length === lineCount && bar.close < Math.min(...recent))
        nextDirection = -1
    } else if (bar.close < lastClose) nextDirection = -1
    else if (recent.length === lineCount && bar.close > Math.max(...recent))
      nextDirection = 1

    if (nextDirection === 0) {
      output.push(hiddenSlot(bar, lastClose))
      continue
    }
    const close = bar.close
    output.push({
      ...bar,
      open: lastClose,
      close,
      high: Math.max(lastClose, close),
      low: Math.min(lastClose, close),
      volume: pendingVolume,
    })
    lastClose = close
    lineCloses.push(close)
    if (lineCloses.length > lineCount) lineCloses.shift()
    direction = nextDirection
    pendingVolume = 0
  }
  return output
}

export function normalizeKagiReversalPercent(value?: number): number {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0.1 &&
    value <= 50
    ? value
    : 1
}

/** Derive source-time-aligned Kagi prices from valid source closes. */
export function kagiPath(
  bars: readonly Bar[],
  reversalPercent?: number,
): KagiPathPoint[] {
  const percent = normalizeKagiReversalPercent(reversalPercent)
  const points: KagiPathPoint[] = []
  let direction: KagiDirection = 0
  let weight: KagiWeight = 'thin'
  let extreme: number | null = null
  let linePrice: number | null = null
  let previousSwingHigh: number | null = null
  let previousSwingLow: number | null = null

  for (let sourceIndex = 0; sourceIndex < bars.length; sourceIndex += 1) {
    const bar = bars[sourceIndex]!
    if (!Number.isFinite(bar.time) || !Number.isFinite(bar.close)) continue
    const close = bar.close
    if (extreme === null || linePrice === null) {
      extreme = close
      linePrice = close
      points.push({
        time: bar.time,
        sourceIndex,
        price: close,
        direction,
        weight,
      })
      continue
    }

    if (direction === 0) {
      if (close > extreme) {
        direction = 1
        extreme = close
        linePrice = close
      } else if (close < extreme) {
        direction = -1
        extreme = close
        linePrice = close
      }
    } else if (direction > 0) {
      if (close > extreme) {
        extreme = close
        linePrice = close
        if (previousSwingHigh !== null && close > previousSwingHigh)
          weight = 'thick'
      } else if (
        close < extreme &&
        extreme - close >= Math.abs(extreme) * (percent / 100)
      ) {
        previousSwingHigh = extreme
        direction = -1
        extreme = close
        linePrice = close
        if (previousSwingLow !== null && close < previousSwingLow)
          weight = 'thin'
      } else {
        linePrice = extreme
      }
    } else if (close < extreme) {
      extreme = close
      linePrice = close
      if (previousSwingLow !== null && close < previousSwingLow) weight = 'thin'
    } else if (
      close > extreme &&
      close - extreme >= Math.abs(extreme) * (percent / 100)
    ) {
      previousSwingLow = extreme
      direction = 1
      extreme = close
      linePrice = close
      if (previousSwingHigh !== null && close > previousSwingHigh)
        weight = 'thick'
    } else {
      linePrice = extreme
    }

    points.push({
      time: bar.time,
      sourceIndex,
      price: linePrice,
      direction,
      weight,
    })
  }
  return points
}

export function kagiBars(
  bars: readonly Bar[],
  points: readonly KagiPathPoint[],
): Bar[] {
  const pointBySourceIndex = new Map(
    points.map((point) => [point.sourceIndex, point] as const),
  )
  let previousPrice: number | null = null
  return bars.map((bar, sourceIndex) => {
    const price = pointBySourceIndex.get(sourceIndex)?.price ?? previousPrice
    if (price === null || price === undefined || !Number.isFinite(price)) {
      return bar
    }
    const open = previousPrice ?? price
    previousPrice = price
    return {
      ...bar,
      open,
      high: Math.max(open, price),
      low: Math.min(open, price),
      close: price,
    }
  })
}

export function normalizePointAndFigureBoxSizePercent(value?: number): number {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0.1 &&
    value <= 50
    ? value
    : 1
}

export function normalizePointAndFigureReversalBoxes(value?: number): number {
  return Number.isInteger(value) &&
    value !== undefined &&
    value >= 2 &&
    value <= 10
    ? value
    : 3
}

function safeVolumeSum(total: number, volume: number): number {
  if (!Number.isFinite(volume) || volume < 0) return total
  const next = total + volume
  return Number.isFinite(next) ? next : Number.MAX_VALUE
}

function boxLevel(
  close: number,
  anchor: number,
  boxSize: number,
  direction: 'up' | 'down',
): number {
  const ratio = (close - anchor) / boxSize
  const epsilon = 1e-10
  return direction === 'up'
    ? Math.floor(ratio + epsilon)
    : Math.ceil(ratio - epsilon)
}

export function pointAndFigureSeries(
  bars: readonly Bar[],
  boxSizePercent?: number,
  reversalBoxes?: number,
): PointAndFigureSeries {
  const percent = normalizePointAndFigureBoxSizePercent(boxSizePercent)
  const reversalCount = normalizePointAndFigureReversalBoxes(reversalBoxes)
  const firstIndex = bars.findIndex(
    (bar) => Number.isFinite(bar.time) && Number.isFinite(bar.close),
  )
  if (firstIndex < 0)
    return { anchor: null, boxSize: null, columns: [], bars: [] }

  const anchor = bars[firstIndex]!.close
  const boxSize = Math.abs(anchor) * (percent / 100)
  if (!Number.isFinite(boxSize) || boxSize <= 0)
    return { anchor, boxSize: null, columns: [], bars: [] }

  const columns: PointAndFigureColumn[] = []
  let active: PointAndFigureColumn | null = null
  let extremeLevel = 0
  let pendingVolume = 0
  for (let index = 0; index <= firstIndex; index += 1)
    pendingVolume = safeVolumeSum(pendingVolume, bars[index]!.volume)

  for (
    let sourceIndex = firstIndex + 1;
    sourceIndex < bars.length;
    sourceIndex += 1
  ) {
    const bar = bars[sourceIndex]!
    const volume =
      Number.isFinite(bar.volume) && bar.volume >= 0 ? bar.volume : 0
    if (!Number.isFinite(bar.time) || !Number.isFinite(bar.close)) {
      if (active) active.volume = safeVolumeSum(active.volume, volume)
      else pendingVolume = safeVolumeSum(pendingVolume, volume)
      continue
    }
    const upLevel = boxLevel(bar.close, anchor, boxSize, 'up')
    const downLevel = boxLevel(bar.close, anchor, boxSize, 'down')
    if (!Number.isSafeInteger(upLevel) || !Number.isSafeInteger(downLevel)) {
      if (active) active.volume = safeVolumeSum(active.volume, volume)
      else pendingVolume = safeVolumeSum(pendingVolume, volume)
      continue
    }

    if (!active) {
      if (upLevel >= 1) {
        active = {
          direction: 'X',
          startLevel: 1,
          endLevel: upLevel,
          sourceTime: bar.time,
          volume: safeVolumeSum(pendingVolume, volume),
        }
        columns.push(active)
        extremeLevel = upLevel
        pendingVolume = 0
      } else if (downLevel <= -1) {
        active = {
          direction: 'O',
          startLevel: -1,
          endLevel: downLevel,
          sourceTime: bar.time,
          volume: safeVolumeSum(pendingVolume, volume),
        }
        columns.push(active)
        extremeLevel = downLevel
        pendingVolume = 0
      } else {
        pendingVolume = safeVolumeSum(pendingVolume, volume)
      }
      continue
    }

    if (active.direction === 'X') {
      if (upLevel > extremeLevel) {
        active.endLevel = upLevel
        active.sourceTime = bar.time
        active.volume = safeVolumeSum(active.volume, volume)
        extremeLevel = upLevel
      } else if (extremeLevel - downLevel >= reversalCount) {
        active = {
          direction: 'O',
          startLevel: extremeLevel - 1,
          endLevel: downLevel,
          sourceTime: bar.time,
          volume,
        }
        columns.push(active)
        extremeLevel = downLevel
      } else {
        active.volume = safeVolumeSum(active.volume, volume)
      }
    } else if (downLevel < extremeLevel) {
      active.endLevel = downLevel
      active.sourceTime = bar.time
      active.volume = safeVolumeSum(active.volume, volume)
      extremeLevel = downLevel
    } else if (upLevel - extremeLevel >= reversalCount) {
      active = {
        direction: 'X',
        startLevel: extremeLevel + 1,
        endLevel: upLevel,
        sourceTime: bar.time,
        volume,
      }
      columns.push(active)
      extremeLevel = upLevel
    } else {
      active.volume = safeVolumeSum(active.volume, volume)
    }
  }

  const displayBars = columns.map((column): Bar => {
    const firstPrice = anchor + column.startLevel * boxSize
    const lastPrice = anchor + column.endLevel * boxSize
    return {
      time: column.sourceTime,
      open: firstPrice,
      high: Math.max(firstPrice, lastPrice),
      low: Math.min(firstPrice, lastPrice),
      close: lastPrice,
      volume: column.volume,
    }
  })
  return { anchor, boxSize, columns, bars: displayBars }
}

export function normalizeRangeBarSizePercent(value?: number): number {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0.1 &&
    value <= 50
    ? value
    : 1
}

export function rangeBars(
  bars: readonly Bar[],
  rangeBarSizePercent?: number,
): Bar[] {
  const firstIndex = bars.findIndex(
    (bar) => Number.isFinite(bar.time) && Number.isFinite(bar.close),
  )
  if (firstIndex < 0) return []
  const anchor = bars[firstIndex]!.close
  const rangeSize =
    Math.abs(anchor) * (normalizeRangeBarSizePercent(rangeBarSizePercent) / 100)
  if (!Number.isFinite(rangeSize) || rangeSize <= 0) return []

  const output: Bar[] = []
  let lastRangeClose = anchor
  let previousSourceTime: number | null = null
  let pendingVolume = 0
  const fallbackInterval =
    bars.length > 1 && bars[1]!.time > bars[0]!.time
      ? bars[1]!.time - bars[0]!.time
      : 1
  for (let index = 0; index < firstIndex; index += 1) {
    const sourceBar = bars[index]!
    pendingVolume = safeVolumeSum(pendingVolume, sourceBar.volume)
    if (Number.isFinite(sourceBar.time)) previousSourceTime = sourceBar.time
  }
  pendingVolume = safeVolumeSum(pendingVolume, bars[firstIndex]!.volume)
  previousSourceTime = bars[firstIndex]!.time

  for (
    let sourceIndex = firstIndex + 1;
    sourceIndex < bars.length;
    sourceIndex += 1
  ) {
    const bar = bars[sourceIndex]!
    const volume =
      Number.isFinite(bar.volume) && bar.volume >= 0 ? bar.volume : 0
    if (!Number.isFinite(bar.time) || !Number.isFinite(bar.close)) {
      pendingVolume = safeVolumeSum(pendingVolume, volume)
      if (Number.isFinite(bar.time)) previousSourceTime = bar.time
      continue
    }

    const distance = bar.close - lastRangeClose
    const rangeCount = Math.floor(Math.abs(distance) / rangeSize + 1e-10)
    if (!Number.isSafeInteger(rangeCount) || rangeCount <= 0) {
      pendingVolume = safeVolumeSum(pendingVolume, volume)
      previousSourceTime = bar.time
      continue
    }

    const intervalStart = previousSourceTime ?? bar.time - fallbackInterval
    const intervalWidth = bar.time - intervalStart
    if (!(intervalWidth > 0) || !Number.isFinite(intervalWidth)) {
      pendingVolume = safeVolumeSum(pendingVolume, volume)
      previousSourceTime = bar.time
      continue
    }

    const totalVolume = safeVolumeSum(pendingVolume, volume)
    const volumePerBar = totalVolume / rangeCount
    const direction = distance < 0 ? -1 : 1
    const generated: Bar[] = []
    let allocatedVolume = 0
    let nextClose = lastRangeClose
    let allBarsAreValid = true
    for (let index = 0; index < rangeCount; index += 1) {
      const open = nextClose
      const close = open + direction * rangeSize
      const time =
        index === rangeCount - 1
          ? bar.time
          : intervalStart + (intervalWidth * (index + 1)) / rangeCount
      if (
        !Number.isFinite(open) ||
        !Number.isFinite(close) ||
        !Number.isFinite(time) ||
        (output.length > 0 && time <= output[output.length - 1]!.time) ||
        (generated.length > 0 && time <= generated[generated.length - 1]!.time)
      ) {
        allBarsAreValid = false
        break
      }
      const barVolume =
        index === rangeCount - 1
          ? Math.max(0, totalVolume - allocatedVolume)
          : volumePerBar
      allocatedVolume += barVolume
      generated.push({
        ...bar,
        time,
        open,
        high: Math.max(open, close),
        low: Math.min(open, close),
        close,
        volume: barVolume,
      })
      nextClose = close
    }
    if (
      allBarsAreValid &&
      generated.length === rangeCount &&
      generated.at(-1)?.time === bar.time
    ) {
      output.push(...generated)
      lastRangeClose = nextClose
      pendingVolume = 0
    } else {
      pendingVolume = safeVolumeSum(pendingVolume, volume)
    }
    previousSourceTime = bar.time
  }
  return output
}

/** Build wickless Renko bricks with a causal trailing ATR(14) box size. */
export function renko(bars: readonly Bar[], boxSizeOverride?: number): Bar[] {
  const output: Bar[] = []
  const ranges: number[] = []
  let lastSourceClose: number | null = null
  let lastBrickClose: number | null = null
  let direction: -1 | 0 | 1 = 0
  let pendingVolume = 0
  let previousSourceTime: number | null = null
  const fallbackInterval =
    bars.length > 1 && bars[1]!.time > bars[0]!.time
      ? bars[1]!.time - bars[0]!.time
      : 1
  const addVolume = (volume: number) => {
    const next = pendingVolume + volume
    pendingVolume = Number.isFinite(next) ? next : Number.MAX_VALUE
  }

  for (const bar of bars) {
    const volumeIsValid = Number.isFinite(bar.volume) && bar.volume >= 0
    if (volumeIsValid) addVolume(bar.volume)
    const validPrices =
      Number.isFinite(bar.time) &&
      Number.isFinite(bar.open) &&
      Number.isFinite(bar.high) &&
      Number.isFinite(bar.low) &&
      Number.isFinite(bar.close) &&
      bar.high >= bar.low
    if (!validPrices) {
      previousSourceTime = Number.isFinite(bar.time)
        ? bar.time
        : previousSourceTime
      continue
    }

    const trueRange =
      lastSourceClose === null
        ? bar.high - bar.low
        : Math.max(
            bar.high - bar.low,
            Math.abs(bar.high - lastSourceClose),
            Math.abs(bar.low - lastSourceClose),
          )
    if (Number.isFinite(trueRange) && trueRange >= 0) {
      ranges.push(trueRange)
      if (ranges.length > 14) ranges.shift()
    }
    lastSourceClose = bar.close

    const previousBrickClose = lastBrickClose
    if (previousBrickClose === null) {
      lastBrickClose = bar.close
      previousSourceTime = bar.time
      continue
    }

    const boxSize =
      boxSizeOverride === undefined
        ? ranges.reduce((sum, range) => sum + range, 0) / ranges.length
        : boxSizeOverride
    if (!Number.isFinite(boxSize) || boxSize <= 0) {
      previousSourceTime = bar.time
      continue
    }

    const delta: number = bar.close - previousBrickClose
    const movement: number = Math.abs(delta)
    const requestedDirection: -1 | 1 = delta < 0 ? -1 : 1
    const reversal: boolean =
      direction !== 0 && requestedDirection !== direction
    let brickCount = 0
    if (direction === 0 || !reversal) {
      brickCount = Math.floor(movement / boxSize)
    } else if (movement >= boxSize * 2) {
      brickCount = Math.floor(movement / boxSize) - 1
    }
    if (!Number.isSafeInteger(brickCount) || brickCount <= 0) {
      previousSourceTime = bar.time
      continue
    }

    const nextDirection = requestedDirection
    const intervalStart = previousSourceTime ?? bar.time - fallbackInterval
    const intervalWidth = bar.time - intervalStart
    if (!(intervalWidth > 0) || !Number.isFinite(intervalWidth)) {
      previousSourceTime = bar.time
      continue
    }
    const volumePerBrick = pendingVolume / brickCount
    let allocatedVolume = 0
    let brickClose: number = previousBrickClose
    const sourceBricks: Bar[] = []
    let allBricksAreValid = true
    for (let index = 0; index < brickCount; index += 1) {
      const isReversalBrick: boolean = reversal && index === 0
      const open: number = isReversalBrick
        ? previousBrickClose + nextDirection * boxSize
        : brickClose
      const close: number = open + nextDirection * boxSize
      if (!Number.isFinite(open) || !Number.isFinite(close)) {
        allBricksAreValid = false
        break
      }
      const time: number =
        index === brickCount - 1
          ? bar.time
          : intervalStart + (intervalWidth * (index + 1)) / brickCount
      if (
        !Number.isFinite(time) ||
        (output.length > 0 && time <= output[output.length - 1]!.time)
      ) {
        allBricksAreValid = false
        break
      }
      const volume =
        index === brickCount - 1
          ? Math.max(0, pendingVolume - allocatedVolume)
          : volumePerBrick
      allocatedVolume += volume
      sourceBricks.push({
        ...bar,
        time,
        open,
        high: Math.max(open, close),
        low: Math.min(open, close),
        close,
        volume,
      })
      brickClose = close
    }
    if (
      allBricksAreValid &&
      sourceBricks.length === brickCount &&
      sourceBricks.at(-1)?.time === bar.time
    ) {
      output.push(...sourceBricks)
      lastBrickClose = brickClose
      direction = nextDirection
      pendingVolume = 0
    }
    previousSourceTime = bar.time
  }
  return output
}

const closeOnly = new Set<ChartStyle>([
  'line',
  'lineWithMarkers',
  'stepLine',
  'area',
  'kagi',
  'baseline',
  'columns',
])

export function priceRangeForStyle(bars: readonly Bar[], style: ChartStyle) {
  if (!closeOnly.has(style)) return priceRangeOf(bars)
  if (!bars.length) return null
  let min = bars[0].close
  let max = min
  for (const bar of bars) {
    min = Math.min(min, bar.close)
    max = Math.max(max, bar.close)
  }
  return { min, max }
}
