import { describe, expect, it, vi } from 'vitest'
import type { Bar } from '../model.js'
import { BUILTIN_INDICATORS, SMA } from './builtins.js'
import { calculateIndicator, calculateIndicators } from './calculate.js'
import type {
  IndicatorCalculationContext,
  IndicatorConfig,
  IndicatorDefinition,
} from './types.js'

const bars: Bar[] = [
  { time: 60_000, open: 1, high: 2, low: 1, close: 1, volume: 10 },
  { time: 120_000, open: 2, high: 3, low: 2, close: 2, volume: 20 },
]

const config = (
  definitionId: string,
  instanceId = definitionId,
): IndicatorConfig => ({
  instanceId,
  definitionId,
  inputs: { period: 1 },
})

const custom = (patch: Partial<IndicatorDefinition>): IndicatorDefinition => ({
  ...SMA,
  id: 'custom',
  name: 'Custom',
  calculate: () =>
    bars.map((bar) => ({ time: bar.time, values: { sma: bar.close } })),
  ...patch,
})

describe('indicator calculation boundary', () => {
  it('converts non-finite output to a gap and keeps aligned finite values', () => {
    const definition = custom({
      calculate: () => [
        { time: bars[0]!.time, values: { sma: Number.POSITIVE_INFINITY } },
        { time: bars[1]!.time, values: { sma: 2 } },
      ],
    })
    expect(
      calculateIndicator(definition, config('custom'), bars)?.points,
    ).toEqual([
      { time: bars[0]!.time, values: { sma: null } },
      { time: bars[1]!.time, values: { sma: 2 } },
    ])
  })

  it('forwards optional calculation context and keeps two-argument definitions working', () => {
    const context: IndicatorCalculationContext = {
      timeZone: 'America/New_York',
    }
    const calculate = vi.fn((source: readonly Bar[]) =>
      source.map((bar) => ({ time: bar.time, values: { sma: bar.close } })),
    )
    const definition = custom({ calculate })
    expect(
      calculateIndicator(definition, config('custom'), bars, context)?.points,
    ).toHaveLength(2)
    expect(calculate).toHaveBeenCalledExactlyOnceWith(
      bars,
      { period: 1 },
      context,
    )
  })

  it('rejects time or length mismatch and catches calculation errors', () => {
    const wrongTime = custom({
      calculate: () => [
        { time: 0, values: { sma: 1 } },
        { time: bars[1]!.time, values: { sma: 2 } },
      ],
    })
    const wrongLength = custom({ calculate: () => [] })
    const throws = custom({
      calculate: () => {
        throw new Error('bad script')
      },
    })
    expect(calculateIndicator(wrongTime, config('custom'), bars)).toBeNull()
    expect(calculateIndicator(wrongLength, config('custom'), bars)).toBeNull()
    expect(calculateIndicator(throws, config('custom'), bars)).toBeNull()
  })

  it('isolates one failed definition and leaves other active studies usable', () => {
    const fails = vi.fn(() => {
      throw new Error('failed')
    })
    const bad = custom({ id: 'bad', calculate: fails })
    const results = calculateIndicators(
      bars,
      [config('bad'), config('sma')],
      [...BUILTIN_INDICATORS, bad],
    )
    expect(results.map((item) => item.config.definitionId)).toEqual(['sma'])
    expect(fails).toHaveBeenCalledOnce()
  })

  it('returns an aligned empty result for an empty source', () => {
    expect(
      calculateIndicators([], [config('sma')], BUILTIN_INDICATORS)[0]?.points,
    ).toEqual([])
  })
})
