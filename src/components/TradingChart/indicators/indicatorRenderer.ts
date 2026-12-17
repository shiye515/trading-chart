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
  if (indicator.definition.id === 'rsi') {
    min = 0
    max = 100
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
  for (let tick = 0; tick <= 2; tick++) {
    const value = max - ((max - min) * tick) / 2
    const row = y(value)
    ctx.strokeStyle = theme.gridColor
    ctx.beginPath()
    ctx.moveTo(plotX, row + 0.5)
    ctx.lineTo(plotX + plotWidth, row + 0.5)
    ctx.stroke()
    ctx.fillStyle = theme.axisMinorColor
    ctx.fillText(formatValue(value), axisX, row, 58)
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
