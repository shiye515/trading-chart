import { describe, expect, it } from 'vitest'
import {
  mergeIndicatorDefinitions,
  normalizeIndicatorConfig,
  normalizeIndicatorDefinitions,
} from './registry.js'
import type { IndicatorDefinition } from './types.js'
import type { Bar } from '../model.js'

const definition = (id: string, name = id): IndicatorDefinition => ({
  id,
  name,
  shortName: name,
  pane: 'overlay',
  inputs: [
    { id: 'length', name: 'Length', default: 9, min: 1, max: 20, step: 1 },
  ],
  plots: [{ id: 'value', name: 'Value', type: 'line', color: '#fff' }],
  calculate: (bars) =>
    bars.map((bar) => ({ time: bar.time, values: { value: bar.close } })),
})

describe('indicator registry', () => {
  it('keeps valid built-ins and custom definitions and allows custom override', () => {
    const builtin = definition('sma', 'Built-in SMA')
    const custom = definition('sma', 'Custom SMA')
    const merged = mergeIndicatorDefinitions(
      [builtin],
      [definition('custom'), custom, definition('custom', 'Duplicate')],
    )
    expect(merged.map(({ id, name }) => [id, name])).toEqual([
      ['sma', 'Custom SMA'],
      ['custom', 'custom'],
    ])
  })

  it('ignores malformed ids, inputs, plots and duplicate definition ids', () => {
    const invalidId = { ...definition('bad'), id: 'not valid' }
    const badDefault = {
      ...definition('bad-default'),
      inputs: [{ id: 'x', name: 'X', default: 30, min: 0, max: 10, step: 1 }],
    }
    const badPlotRef = {
      ...definition('bad-ref'),
      calculate: () => [{ time: 0, values: { absent: 1 } }],
    }
    expect(
      normalizeIndicatorDefinitions([
        definition('ok'),
        definition('ok', 'Duplicate'),
        invalidId,
        badDefault,
        badPlotRef,
      ]).map(({ id }) => id),
    ).toEqual(['ok'])
  })

  it('rejects calculations that throw or return misaligned outputs', () => {
    const throws = {
      ...definition('throws'),
      calculate: () => {
        throw new Error('bad')
      },
    }
    const short = { ...definition('short'), calculate: () => [] }
    const badTimes = {
      ...definition('time'),
      calculate: (bars: readonly Bar[]) =>
        bars.map((bar) => ({
          time: bar.time + 1,
          values: { value: bar.close },
        })),
    }
    expect(normalizeIndicatorDefinitions([throws, short, badTimes])).toEqual([])
  })

  it('filters unknown configs and clamps, steps, and defaults inputs', () => {
    const def = definition('sma')
    expect(
      normalizeIndicatorConfig(
        [
          { instanceId: 'one', definitionId: 'missing', inputs: {} },
          { instanceId: 'two', definitionId: 'sma', inputs: { length: 500 } },
          { instanceId: 'three', definitionId: 'sma', inputs: { length: NaN } },
        ],
        [def],
      ),
    ).toEqual([
      { instanceId: 'two', definitionId: 'sma', inputs: { length: 20 } },
      { instanceId: 'three', definitionId: 'sma', inputs: { length: 9 } },
    ])
  })
})
