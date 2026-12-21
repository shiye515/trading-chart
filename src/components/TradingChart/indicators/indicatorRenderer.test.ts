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

  it('uses a fixed 0-100 scale and 20/80 reference guides for Stochastic', () => {
    const ctx = createFake2DContext()
    const stochastic = result(
      'stochastic',
      bars.map((bar, index) => ({
        time: bar.time,
        values: {
          k: [null, 20, 50, 80, 100][index]!,
          d: [null, 30, 55, 75, 90][index]!,
        },
      })),
    )
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: stochastic,
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '80.00', '60.00', '40.00', '20.00', '0.00'])
      expect(labels).toContain(label)
    const guideRows = ctx.calls.filter(
      (call) =>
        call.op === 'stroke' &&
        call.style.strokeStyle === lightTheme.axisMinorColor,
    )
    expect(guideRows.length).toBeGreaterThanOrEqual(2)
    const plottedLines = ctx.calls.filter(
      (call) =>
        call.op === 'stroke' &&
        [
          stochastic.definition.plots[0]!.color,
          stochastic.definition.plots[1]!.color,
        ].includes(String(call.style.strokeStyle)),
    )
    expect(plottedLines).toHaveLength(2)
  })

  it('uses a fixed 0-100 scale and 20/80 guides for Stochastic RSI', () => {
    const ctx = createFake2DContext()
    const stochRsi = result(
      'stochasticRsi',
      bars.map((bar, index) => ({
        time: bar.time,
        values: {
          k: [null, 15, 45, 85, 95][index]!,
          d: [null, 25, 50, 75, 90][index]!,
        },
      })),
    )
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: stochRsi,
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '80.00', '60.00', '40.00', '20.00', '0.00'])
      expect(labels).toContain(label)
    const plottedLines = ctx.calls.filter(
      (call) =>
        call.op === 'stroke' &&
        stochRsi.definition.plots.some(
          (plot) => call.style.strokeStyle === plot.color,
        ),
    )
    expect(plottedLines).toHaveLength(2)
  })

  it('uses a fixed 0-100 scale and 20/80 guides for MFI', () => {
    const ctx = createFake2DContext()
    const mfi = result(
      'mfi',
      bars.map((bar, index) => ({
        time: bar.time,
        values: { mfi: [null, 20, 50, 80, 100][index]! },
      })),
    )
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: mfi,
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '80.00', '60.00', '40.00', '20.00', '0.00'])
      expect(labels).toContain(label)
    expect(
      ctx.calls.filter(
        (call) =>
          call.op === 'stroke' &&
          call.style.strokeStyle === lightTheme.axisMinorColor,
      ).length,
    ).toBeGreaterThanOrEqual(2)
  })

  it('uses a fixed -100-0 scale and -80/-20 guides for Williams %R', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'williamsR',
        pts('williamsR', [-100, -80, -50, -20, 0]),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of [
      '−100.00',
      '−80.00',
      '−60.00',
      '−40.00',
      '−20.00',
      '0.00',
    ])
      expect(labels).toContain(label)
    expect(
      ctx.calls.filter(
        (call) =>
          call.op === 'stroke' &&
          call.style.strokeStyle === lightTheme.axisMinorColor,
      ).length,
    ).toBeGreaterThanOrEqual(4)
  })

  it('uses a fixed -100 to 100 scale and ±50/zero guides for CMO', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'chandeMomentumOscillator',
        pts('cmo', [null, -100, -50, 50, 100]),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '50.00', '0.00', '−50.00', '−100.00'])
      expect(labels).toContain(label)
    expect(
      ctx.calls.filter(
        (call) =>
          call.op === 'moveTo' &&
          call.args[0] === 20 &&
          call.style.strokeStyle === lightTheme.axisMinorColor &&
          JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
      ),
    ).toHaveLength(3)
  })

  it('uses a fixed -100 to 100 scale and ±25/zero guides for TSI', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'trueStrengthIndex',
        bars.map((bar, index) => ({
          time: bar.time,
          values: {
            tsi: [null, -100, -25, 25, 100][index]!,
            signal: [null, -50, 0, 40, 80][index]!,
          },
        })),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '50.00', '0.00', '−50.00', '−100.00'])
      expect(labels).toContain(label)
    const guideRows = ctx.calls.filter(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 20 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(guideRows).toHaveLength(3)
  })

  it('uses a fixed 0-100 scale and 30/70 guides for Aroon', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'aroon',
        bars.map((bar, index) => ({
          time: bar.time,
          values: {
            up: [null, 30, 50, 70, 100][index]!,
            down: [null, 70, 50, 30, 0][index]!,
          },
        })),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '80.00', '60.00', '40.00', '20.00', '0.00'])
      expect(labels).toContain(label)
    expect(
      ctx.calls.filter(
        (call) =>
          call.op === 'stroke' &&
          call.style.strokeStyle === lightTheme.axisMinorColor,
      ).length,
    ).toBeGreaterThanOrEqual(2)
  })

  it('uses a fixed -100 to 100 scale and ±25/zero guides for TSI', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'trueStrengthIndex',
        bars.map((bar, index) => ({
          time: bar.time,
          values: {
            tsi: [null, -100, -25, 25, 100][index]!,
            signal: [null, -50, 0, 40, 80][index]!,
          },
        })),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '50.00', '0.00', '−50.00', '−100.00'])
      expect(labels).toContain(label)
    const guideRows = ctx.calls.filter(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 20 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(guideRows).toHaveLength(3)
  })

  it('uses a fixed 0-100 scale with ADX 25 and zero guides', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'averageDirectionalIndex',
        bars.map((bar, index) => ({
          time: bar.time,
          values: {
            adx: [null, 0, 25, 50, 100][index]!,
            plusDI: [null, 20, 30, 40, 50][index]!,
            minusDI: [null, 50, 40, 30, 20][index]!,
          },
        })),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '80.00', '60.00', '40.00', '20.00', '0.00'])
      expect(labels).toContain(label)
    const dashedRows = ctx.calls
      .filter(
        (call) =>
          call.op === 'moveTo' &&
          call.args[0] === 20 &&
          call.style.strokeStyle === lightTheme.axisMinorColor &&
          JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
      )
      .map((call) => call.args[1])
    expect(dashedRows).toContain(
      pane.top + 18 + 0.75 * (pane.height - 30) + 0.5,
    )
    expect(dashedRows).toContain(pane.top + 18 + (pane.height - 30) + 0.5)
  })

  it('uses a fixed 0-100 scale with Ultimate Oscillator 30/70 and zero guides', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'ultimateOscillator',
        pts('ultimateOscillator', [null, 30, 50, 70, 100]),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '80.00', '60.00', '40.00', '20.00', '0.00'])
      expect(labels).toContain(label)
    const guides = ctx.calls.filter(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 20 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(guides).toHaveLength(3)
  })

  it('uses a fixed 0-100 scale and 38.2/61.8 guides for CHOP', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'choppinessIndex',
        pts('choppiness', [null, 20, 40, 60, 80]),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    for (const label of ['100.00', '80.00', '60.00', '40.00', '20.00', '0.00'])
      expect(labels).toContain(label)
    const guides = ctx.calls.filter(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 20 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(guides).toHaveLength(2)
  })

  it('keeps the Vortex 1.0 reference visible while autoscaling both lines', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'vortex',
        bars.map((bar, index) => ({
          time: bar.time,
          values: {
            plusVI: [null, 0.5, 1.5, 0.75, 1.2][index]!,
            minusVI: [null, 1.2, 0.7, 1.1, 0.8][index]!,
          },
        })),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    expect(labels).toContain('0.00')
    expect(labels).toContain('1.00')
    const guides = ctx.calls.filter(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 20 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(guides).toHaveLength(1)
  })

  it('keeps Bollinger %B references visible while including overshoot values', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'bollingerPercentB',
        pts('percentB', [null, -0.5, 1.5, 0.5, null]),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    expect(labels).toContain('0.00')
    expect(labels).toContain('1.00')
    const guides = ctx.calls.filter(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 20 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(guides).toHaveLength(2)
    const plotRows = ctx.calls
      .filter(
        (call) =>
          call.op === 'lineTo' &&
          typeof call.args[0] === 'number' &&
          call.args[0] > 20 &&
          call.args[0] < 320,
      )
      .map((call) => call.args[1])
    expect(plotRows).toContain(pane.top + 18)
    expect(plotRows).toContain(pane.top + pane.height - 12)
  })

  it('includes zero and draws a baseline for Bollinger Bandwidth', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 20,
      plotWidth: 300,
      axisSide: 'right',
      pane,
      indicator: result(
        'bollingerBandwidth',
        pts('bandwidth', [null, 2, 5, 3, null]),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    expect(labels).toContain('0.00')
    const baselines = ctx.calls.filter(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 20 &&
        call.args[1] === pane.top + pane.height - 12 + 0.5 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baselines).toHaveLength(1)
  })

  it('keeps the ATR pane value axis non-negative', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result('atr', pts('atr', [null, 2, 4, 1, 3])),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    expect(labels).toContain('0.00')
    expect(labels).toContain('4.00')
    expect(
      ctx.calls.every((call) =>
        call.args.every(
          (arg) => typeof arg !== 'number' || Number.isFinite(arg),
        ),
      ),
    ).toBe(true)
  })

  it('shows CCI guides at -100 and 100 without clamping its scale', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result('cci', pts('cci', [null, -150, 150, 20, 0])),
      theme: lightTheme,
    })
    const guides = ctx.calls.filter(
      (call) =>
        call.op === 'moveTo' &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(guides).toHaveLength(2)
    const top = pane.top + 18
    const bottom = pane.top + pane.height - 12
    expect(guides.map((call) => call.args[1])).toEqual([
      expect.closeTo(top + ((150 + 100) / 300) * (bottom - top) + 0.5),
      expect.closeTo(top + ((150 - 100) / 300) * (bottom - top) + 0.5),
    ])
  })

  it('shows ROC baseline at zero on a signed percentage scale', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result('roc', pts('roc', [null, -15, 10, 20, -5])),
      theme: lightTheme,
    })
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (20 / 35) * (pane.height - 30) + 0.5,
    )
  })

  it('shows OBV values around a zero baseline', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result('obv', pts('obv', [0, 5, -3, 9, 0])),
      theme: lightTheme,
    })
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (9 / 12) * (pane.height - 30) + 0.5,
    )
  })

  it('keeps PVT scale around zero and draws its baseline', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result('priceVolumeTrend', pts('pvt', [null, -20, 5, 30, 10])),
      theme: lightTheme,
    })
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (30 / 50) * (pane.height - 30) + 0.5,
    )
  })

  it('keeps ADL scale around zero and draws its baseline', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result(
        'accumulationDistribution',
        pts('adl', [null, -20, 5, 30, 10]),
      ),
      theme: lightTheme,
    })
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (30 / 50) * (pane.height - 30) + 0.5,
    )
  })

  it('keeps CMF scale around zero and draws its baseline', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result(
        'chaikinMoneyFlow',
        pts('cmf', [null, -0.5, 0.25, 0.8, 0.2]),
      ),
      theme: lightTheme,
    })
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (0.8 / 1.3) * (pane.height - 30) + 0.5,
    )
  })

  it('keeps Chaikin Oscillator scale around zero and draws its baseline', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result(
        'chaikinOscillator',
        pts('chaikin', [null, -20, 5, 30, 10]),
      ),
      theme: lightTheme,
    })
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (30 / 50) * (pane.height - 30) + 0.5,
    )
  })

  it('keeps Chaikin Volatility on a signed scale and draws its zero baseline', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result(
        'chaikinVolatility',
        pts('chaikinVolatility', [null, -20, 5, 30, 10]),
      ),
      theme: lightTheme,
    })
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (30 / 50) * (pane.height - 30) + 0.5,
    )
  })

  it('keeps PPO unbounded on a signed scale and draws its zero baseline', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result(
        'ppo',
        bars.map((bar, index) => ({
          time: bar.time,
          values: {
            ppo: [null, -150, 50, 300, 100][index]!,
            signal: null,
            histogram: null,
          },
        })),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    expect(labels).toContain('−150.00')
    expect(labels).toContain('300.00')
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (300 / 450) * (pane.height - 30) + 0.5,
    )
  })

  it('keeps TRIX on a signed, unbounded axis with a zero baseline', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result(
        'trix',
        bars.map((bar, index) => ({
          time: bar.time,
          values: { trix: [null, -150, 40, 250, 75][index]!, signal: null },
        })),
      ),
      theme: lightTheme,
    })
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    expect(labels).toContain('−150.00')
    expect(labels).toContain('250.00')
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (250 / 400) * (pane.height - 30) + 0.5,
    )
  })

  it('keeps Elder Force Index scale around zero and draws its baseline', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result(
        'elderForceIndex',
        pts('forceIndex', [null, -20, 5, 30, 10]),
      ),
      theme: lightTheme,
    })
    const baseline = ctx.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.args[0] === 0 &&
        call.style.strokeStyle === lightTheme.axisMinorColor &&
        JSON.stringify(call.style.lineDash) === JSON.stringify([4, 3]),
    )
    expect(baseline?.args[1]).toBeCloseTo(
      pane.top + 18 + (30 / 50) * (pane.height - 30) + 0.5,
    )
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

  it('renders Awesome Oscillator histogram columns above and below zero', () => {
    const ctx = createFake2DContext()
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: result('awesomeOscillator', pts('ao', [-2, -1, 0, 1, 2])),
      theme: lightTheme,
    })
    const baseline = pane.top + 18 + (pane.height - 30) / 2
    const columns = ctx.calls.filter(
      (call) => call.op === 'fillRect' && call.style.fillStyle === '#26a69a',
    )
    expect(columns).toHaveLength(5)
    expect(Number(columns[0]!.args[1])).toBe(baseline)
    expect(
      Number(columns[0]!.args[1]) + Number(columns[0]!.args[3]),
    ).toBeGreaterThan(baseline)
    expect(Number(columns[4]!.args[1])).toBeLessThan(baseline)
  })

  it('renders Volume bars in mutually exclusive up/down colors from zero', () => {
    const ctx = createFake2DContext()
    const volume = result(
      'volume',
      bars.map((bar, index) => ({
        time: bar.time,
        values: {
          upVolume: [10, 0, null, null, null][index] ?? null,
          downVolume: [null, null, 12, 8, null][index] ?? null,
        },
      })),
    )
    renderIndicatorPane(ctx, {
      bars,
      viewport,
      plotX: 0,
      plotWidth: 100,
      axisSide: 'right',
      pane,
      indicator: volume,
      theme: lightTheme,
    })
    const up = ctx.calls.filter(
      (call) => call.op === 'fillRect' && call.style.fillStyle === '#089981',
    )
    const down = ctx.calls.filter(
      (call) => call.op === 'fillRect' && call.style.fillStyle === '#f23645',
    )
    expect(up).toHaveLength(2)
    expect(down).toHaveLength(2)
    expect(up[0]!.args[1]).toBeGreaterThan(118)
    expect(up[0]!.args[3]).toBeLessThanOrEqual(120)
    expect(
      [...up, ...down].every(
        (column) =>
          Number(column.args[1]) >= 118 &&
          Number(column.args[1]) + Number(column.args[3]) <= 239,
      ),
    ).toBe(true)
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
