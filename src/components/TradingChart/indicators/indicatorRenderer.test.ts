import { describe, expect, it } from 'vitest'
import { createFake2DContext } from '../../../test/fake2d.js'
import { barCentreX } from '../scale.js'
import { darkTheme, lightTheme } from '../theme.js'
import { BUILTIN_INDICATORS } from './builtins.js'
import type { IndicatorResult } from './calculate.js'
import { indicatorPaneRange, renderIndicatorPane } from './indicatorRenderer.js'

const bars = Array.from({ length: 5 }, (_, index) => ({
  time: index * 60_000,
  open: 100,
  high: 101,
  low: 99,
  close: 100,
  volume: 10,
}))
const viewport = { barSpacing: 20, rightOffset: 0 }
const pane = { index: 0, top: 100, height: 150 }
const result = (
  definitionId: string,
  points: IndicatorResult['points'],
): IndicatorResult => {
  const definition = BUILTIN_INDICATORS.find(
    (item) => item.id === definitionId,
  )!
  return {
    config: { instanceId: definitionId, definitionId, inputs: {} },
    definition,
    points,
  }
}
const pts = (plot: string, values: Array<number | null>) =>
  values.map((value, index) => ({
    time: bars[index]!.time,
    values: { [plot]: value },
  }))

describe('indicatorPaneRange', () => {
  it('uses finite values and gives a constant output visible padding', () => {
    expect(indicatorPaneRange([Number.NaN, -2, 4])).toEqual({ min: -2, max: 4 })
    const padded = indicatorPaneRange([10, 10])
    expect(padded?.min).toBeLessThan(10)
    expect(padded?.max).toBeGreaterThan(10)
    expect(indicatorPaneRange([Number.NaN])).toBeNull()
  })
})

describe('renderIndicatorPane', () => {
  it('draws an independent line scale and labels it on the requested side', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 68,
      plotWidth: 400,
      axisSide: 'left',
      pane,
      indicator: result('rsi', pts('rsi', [null, 20, 40, 60, 80])),
      theme: darkTheme,
    })
    expect(
      ctx.calls.some(
        (call) => call.op === 'fillText' && call.args[0] === 'RSI',
      ),
    ).toBe(true)
    expect(
      ctx.calls.some(
        (call) =>
          call.op === 'fillText' &&
          call.args[0] === '0.00' &&
          call.args[1] === 6,
      ),
    ).toBe(true)
    expect(
      ctx.calls.some(
        (call) =>
          call.op === 'moveTo' &&
          call.args[0] === barCentreX(1, 4, viewport, 400) + 68,
      ),
    ).toBe(true)
  })

  it('paints histogram bars around zero and clips all plots to the pane', () => {
    const ctx = createFake2DContext()
    const macd = {
      id: 'customMacd',
      name: 'MACD',
      shortName: 'MACD',
      pane: 'separate' as const,
      inputs: [],
      plots: [
        {
          id: 'histogram',
          name: 'Histogram',
          type: 'histogram' as const,
          color: '#123456',
        },
      ],
      calculate: () => [],
    }
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: {
        config: { instanceId: 'm', definitionId: 'm', inputs: {} },
        definition: macd,
        points: pts('histogram', [-2, -1, 0, 1, 2]),
      },
      theme: lightTheme,
    })
    expect(ctx.calls).toContainEqual(
      expect.objectContaining({ op: 'rect', args: [0, 118, 100, 120] }),
    )
    const columns = ctx.calls.filter(
      (call) => call.op === 'fillRect' && call.style.fillStyle === '#123456',
    )
    expect(columns).toHaveLength(5)
    for (const column of columns) {
      expect(Number(column.args[1])).toBeGreaterThanOrEqual(118)
      expect(
        Number(column.args[1]) + Number(column.args[3]),
      ).toBeLessThanOrEqual(238)
    }
  })

  it('shows a named empty pane without drawing NaN or Infinity coordinates', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 400,
      axisSide: 'right',
      pane,
      indicator: result('rsi', pts('rsi', [null, null, null, null, null])),
      theme: lightTheme,
    })
    expect(
      ctx.calls.some(
        (call) => call.op === 'fillText' && call.args[0] === 'RSI',
      ),
    ).toBe(true)
    expect(
      ctx.calls.every((call) =>
        call.args.every(
          (arg) => typeof arg !== 'number' || Number.isFinite(arg),
        ),
      ),
    ).toBe(true)
  })
})
