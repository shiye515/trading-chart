import { clamp, type Bar, type ViewportState } from '../model.js'
import { barCentreX, visibleIndexRange } from '../scale.js'
import { formatValue } from '../format.js'
import { timeTicks } from '../ticks.js'
import type { ChartTheme } from '../theme.js'
import type { IndicatorResult } from './calculate.js'
import type { IndicatorPaneRect } from './layout.js'

export interface IndicatorPaneRenderInput {
  bars: readonly Bar[]
  viewport: ViewportState
  plotX: number
  plotWidth: number
  axisSide: 'left' | 'right'
  pane: IndicatorPaneRect
  indicator: IndicatorResult
  theme: ChartTheme
  timeZone?: string
}

function outputValues(
  input: IndicatorPaneRenderInput,
  first: number,
  last: number,
) {
  const values: number[] = []
  for (const point of input.indicator.points.slice(first, last + 1))
    for (const plot of input.indicator.definition.plots) {
      const value = point.values[plot.id]
      if (typeof value === 'number' && Number.isFinite(value))
        values.push(value)
    }
  return values
}

/** Paint one independent indicator scale while sharing the chart's bar x axis. */
export function renderIndicatorPane(
  ctx: CanvasRenderingContext2D,
  input: IndicatorPaneRenderInput,
): void {
  const { bars, viewport, plotX, plotWidth, pane, indicator, theme, axisSide } =
    input
  ctx.fillStyle = theme.background
  ctx.fillRect(plotX, pane.top, plotWidth, pane.height)
  ctx.strokeStyle = theme.borderColor
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(plotX, pane.top + 0.5)
  ctx.lineTo(plotX + plotWidth, pane.top + 0.5)
  ctx.stroke()
  ctx.font = `bold 11px ${theme.fontFamily}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = theme.mutedTextColor
  ctx.fillText(indicator.definition.shortName, plotX + 6, pane.top + 4)
  if (!bars.length || !plotWidth || !pane.height) return

  const { first, last } = visibleIndexRange(bars.length, viewport, plotWidth)
  if (last < first) return
  const sample = outputValues(input, first, last)
  if (!sample.length) return
  let min = Math.min(...sample)
  let max = Math.max(...sample)
  const williamsR = indicator.definition.id === 'williamsR'
  const aroon = indicator.definition.id === 'aroon'
  const adx = indicator.definition.id === 'averageDirectionalIndex'
  const tsi = indicator.definition.id === 'trueStrengthIndex'
  const ultimateOscillator = indicator.definition.id === 'ultimateOscillator'
  const cmo = indicator.definition.id === 'chandeMomentumOscillator'
  const chop = indicator.definition.id === 'choppinessIndex'
  const percentB = indicator.definition.id === 'bollingerPercentB'
  const bandwidth = indicator.definition.id === 'bollingerBandwidth'
  const vortex = indicator.definition.id === 'vortex'
  const boundedOscillator =
    indicator.definition.id === 'rsi' ||
    indicator.definition.id === 'stochastic' ||
    indicator.definition.id === 'stochasticRsi' ||
    indicator.definition.id === 'stochasticRsi' ||
    indicator.definition.id === 'mfi' ||
    adx
  if (williamsR) {
    min = -100
    max = 0
  } else if (tsi) {
    min = -100
    max = 100
  } else if (cmo) {
    min = -100
    max = 100
  } else if (boundedOscillator || aroon || ultimateOscillator || chop) {
    min = 0
    max = 100
  } else if (percentB) {
    min = Math.min(min, 0)
    max = Math.max(max, 1)
  } else if (bandwidth) {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (vortex) {
    min = 0
    max = Math.max(1, max)
  } else if (indicator.definition.id === 'atr') {
    min = 0
    if (max <= 0) max = 1
  } else if (indicator.definition.id === 'cci') {
    min = Math.min(min, -100)
    max = Math.max(max, 100)
  } else if (indicator.definition.id === 'roc') {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (indicator.definition.id === 'obv') {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (indicator.definition.id === 'priceVolumeTrend') {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (indicator.definition.id === 'accumulationDistribution') {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (
    indicator.definition.id === 'chaikinOscillator' ||
    indicator.definition.id === 'chaikinVolatility'
  ) {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (indicator.definition.id === 'chaikinMoneyFlow') {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (indicator.definition.id === 'ppo') {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (indicator.definition.id === 'trix') {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (indicator.definition.id === 'elderForceIndex') {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  } else if (
    indicator.definition.plots.some((plot) => plot.type === 'histogram')
  ) {
    min = Math.min(0, min)
    max = Math.max(0, max)
  }
  if (min === max) {
    const padding = Math.max(1, Math.abs(min) * 0.05)
    min -= padding
    max += padding
  }
  const top = pane.top + 18
  const bottom = pane.top + pane.height - 12
  if (bottom <= top) return
  const y = (value: number) =>
    top + ((max - value) / (max - min)) * (bottom - top)
  const axisX = axisSide === 'left' ? plotX - 62 : plotX + plotWidth + 6

  ctx.font = `11px ${theme.fontFamily}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = axisSide === 'left' ? 'right' : 'left'
  ctx.lineWidth = 1
  ctx.setLineDash([1, 2])
  const boundedMomentum =
    indicator.definition.id === 'stochastic' ||
    indicator.definition.id === 'stochasticRsi' ||
    indicator.definition.id === 'stochasticRsi' ||
    indicator.definition.id === 'mfi' ||
    williamsR ||
    aroon ||
    adx ||
    vortex ||
    ultimateOscillator ||
    chop
  const tickCount = tsi || cmo ? 4 : boundedMomentum ? 5 : 2
  for (let tick = 0; tick <= tickCount; tick++) {
    const value = max - ((max - min) * tick) / tickCount
    const row = y(value)
    const referenceLevel = williamsR
      ? value === -20 || value === -80
      : aroon
        ? value === 30 || value === 70
        : adx
          ? value === 25
          : vortex
            ? value === 1
            : ultimateOscillator
              ? value === 30 || value === 70
              : cmo
                ? value === -50 || value === 50
                : chop
                  ? false
                  : value === 20 || value === 80
    ctx.strokeStyle =
      boundedMomentum && referenceLevel ? theme.axisMinorColor : theme.gridColor
    ctx.beginPath()
    ctx.moveTo(plotX, row + 0.5)
    ctx.lineTo(plotX + plotWidth, row + 0.5)
    ctx.stroke()
    ctx.fillStyle = theme.axisMinorColor
    ctx.fillText(formatValue(value), axisX, row, 58)
  }
  if (
    williamsR ||
    aroon ||
    adx ||
    vortex ||
    tsi ||
    ultimateOscillator ||
    cmo ||
    chop ||
    percentB
  ) {
    ctx.strokeStyle = theme.axisMinorColor
    ctx.lineWidth = 1
    ctx.setLineDash([4, 3])
    const levels = williamsR
      ? [-80, -20]
      : aroon
        ? [30, 70]
        : tsi
          ? [-25, 25]
          : cmo
            ? [-50, 50]
            : adx
              ? [25]
              : vortex
                ? [1]
                : chop
                  ? [38.2, 61.8]
                  : percentB
                    ? [0, 1]
                    : [30, 70]
    for (const value of levels) {
      const row = y(value)
      ctx.beginPath()
      ctx.moveTo(plotX, row + 0.5)
      ctx.lineTo(plotX + plotWidth, row + 0.5)
      ctx.stroke()
      if (percentB) {
        ctx.fillStyle = theme.axisMinorColor
        ctx.textAlign = axisSide === 'left' ? 'right' : 'left'
        ctx.fillText(formatValue(value), axisX, row, 58)
      } else if (vortex) {
        ctx.fillStyle = theme.axisMinorColor
        ctx.textAlign = axisSide === 'left' ? 'right' : 'left'
        ctx.fillText(formatValue(value), axisX, row, 58)
      }
    }
    if (adx || tsi || ultimateOscillator || cmo) {
      const row = y(0)
      ctx.beginPath()
      ctx.moveTo(plotX, row + 0.5)
      ctx.lineTo(plotX + plotWidth, row + 0.5)
      ctx.stroke()
    }
  } else if (indicator.definition.id === 'cci') {
    ctx.strokeStyle = theme.axisMinorColor
    ctx.lineWidth = 1
    ctx.setLineDash([4, 3])
    for (const value of [-100, 100]) {
      const row = y(value)
      ctx.beginPath()
      ctx.moveTo(plotX, row + 0.5)
      ctx.lineTo(plotX + plotWidth, row + 0.5)
      ctx.stroke()
    }
  } else if (
    indicator.definition.id === 'roc' ||
    indicator.definition.id === 'obv' ||
    indicator.definition.id === 'priceVolumeTrend' ||
    indicator.definition.id === 'accumulationDistribution' ||
    indicator.definition.id === 'chaikinOscillator' ||
    indicator.definition.id === 'chaikinVolatility' ||
    indicator.definition.id === 'chaikinMoneyFlow' ||
    indicator.definition.id === 'ppo' ||
    indicator.definition.id === 'trix' ||
    cmo ||
    tsi ||
    adx ||
    bandwidth ||
    indicator.definition.id === 'elderForceIndex'
  ) {
    ctx.strokeStyle = theme.axisMinorColor
    ctx.lineWidth = 1
    ctx.setLineDash([4, 3])
    const row = y(0)
    ctx.beginPath()
    ctx.moveTo(plotX, row + 0.5)
    ctx.lineTo(plotX + plotWidth, row + 0.5)
    ctx.stroke()
  }
  ctx.setLineDash([])

  const ticks = timeTicks(bars, first, last, plotWidth / 90, input.timeZone)
  ctx.strokeStyle = theme.gridColor
  ctx.setLineDash([1, 3])
  ctx.beginPath()
  for (const tick of ticks) {
    const x =
      barCentreX(tick.index, bars.length - 1, viewport, plotWidth) + plotX
    if (x < plotX || x > plotX + plotWidth) continue
    ctx.moveTo(Math.round(x) + 0.5, top)
    ctx.lineTo(Math.round(x) + 0.5, bottom)
  }
  ctx.stroke()
  ctx.setLineDash([])

  ctx.save()
  ctx.beginPath()
  ctx.rect(plotX, top, plotWidth, bottom - top)
  ctx.clip()
  const bodyWidth = Math.max(1, viewport.barSpacing * 0.65)
  for (const plot of indicator.definition.plots) {
    const field = indicator.points
    if (plot.type === 'histogram') {
      ctx.fillStyle = plot.color
      const baseline = y(0)
      for (let index = first; index <= last; index++) {
        const value = field[index]?.values[plot.id]
        if (typeof value !== 'number' || !Number.isFinite(value)) continue
        const x =
          barCentreX(index, bars.length - 1, viewport, plotWidth) + plotX
        const valueY = y(value)
        ctx.fillRect(
          x - bodyWidth / 2,
          Math.min(valueY, baseline),
          bodyWidth,
          Math.max(1, Math.abs(baseline - valueY)),
        )
      }
      continue
    }
    ctx.strokeStyle = plot.color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    let drawing = false
    for (let index = first; index <= last; index++) {
      const value = field[index]?.values[plot.id]
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        drawing = false
        continue
      }
      const x = barCentreX(index, bars.length - 1, viewport, plotWidth) + plotX
      if (!drawing) {
        ctx.moveTo(x, y(value))
        drawing = true
      } else ctx.lineTo(x, y(value))
    }
    ctx.stroke()
  }
  ctx.restore()
}

export function indicatorPaneRange(values: readonly number[]) {
  const finite = values.filter(Number.isFinite)
  if (!finite.length) return null
  let min = Math.min(...finite)
  let max = Math.max(...finite)
  if (min === max) {
    const pad = Math.max(1, Math.abs(min) * 0.05)
    min -= pad
    max += pad
  }
  return { min: clamp(min, -Number.MAX_VALUE, Number.MAX_VALUE), max }
}
