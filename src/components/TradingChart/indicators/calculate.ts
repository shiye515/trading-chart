import type { Bar } from '../model.js'
import {
  normalizeIndicatorConfig,
  normalizeIndicatorDefinitions,
} from './registry.js'
import type {
  IndicatorConfig,
  IndicatorCalculationContext,
  IndicatorDefinition,
  IndicatorPoint,
} from './types.js'

export interface IndicatorResult {
  config: IndicatorConfig
  definition: IndicatorDefinition
  points: readonly IndicatorPoint[]
}

/** Validate and isolate one user calculation so it cannot break other studies. */
export function calculateIndicator(
  definition: IndicatorDefinition,
  config: IndicatorConfig,
  bars: readonly Bar[],
  context?: IndicatorCalculationContext,
): IndicatorResult | null {
  try {
    const points = definition.calculate(bars, config.inputs, context)
    if (!Array.isArray(points) || points.length !== bars.length) return null
    const valid: IndicatorPoint[] = []
    for (let index = 0; index < points.length; index++) {
      const point = points[index]
      if (
        !point ||
        point.time !== bars[index]!.time ||
        !point.values ||
        typeof point.values !== 'object'
      )
        return null
      const values: Record<string, number | null> = {}
      for (const plot of definition.plots) {
        const value = point.values[plot.id]
        values[plot.id] =
          typeof value === 'number' && Number.isFinite(value) ? value : null
      }
      valid.push({ time: point.time, values })
    }
    return { config, definition, points: valid }
  } catch {
    return null
  }
}

/** Compute valid configured instances independently over the current source bars. */
export function calculateIndicators(
  bars: readonly Bar[],
  configs: readonly IndicatorConfig[],
  definitions: readonly IndicatorDefinition[],
  context?: IndicatorCalculationContext,
): IndicatorResult[] {
  const catalog = normalizeIndicatorDefinitions(definitions)
  const byId = new Map(catalog.map((definition) => [definition.id, definition]))
  const instances = normalizeIndicatorConfig(configs, catalog)
  const result: IndicatorResult[] = []
  for (const config of instances) {
    const definition = byId.get(config.definitionId)
    if (!definition) continue
    const calculated = calculateIndicator(definition, config, bars, context)
    if (calculated) result.push(calculated)
  }
  return result
}
