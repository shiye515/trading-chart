import type { IndicatorConfig, IndicatorDefinition } from './types.js'
import type { Bar } from '../model.js'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const validId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-zA-Z][a-zA-Z0-9._-]*$/.test(value)

function validDefinition(value: unknown): value is IndicatorDefinition {
  if (!isRecord(value)) return false
  const { id, name, shortName, pane, inputs, plots, calculate } = value
  if (
    !validId(id) ||
    typeof name !== 'string' ||
    name.trim() === '' ||
    typeof shortName !== 'string' ||
    shortName.trim() === '' ||
    (pane !== 'overlay' && pane !== 'separate') ||
    !Array.isArray(inputs) ||
    !Array.isArray(plots) ||
    typeof calculate !== 'function'
  ) {
    return false
  }

  const inputIds = new Set<string>()
  for (const input of inputs) {
    if (
      !isRecord(input) ||
      !validId(input.id) ||
      inputIds.has(input.id) ||
      typeof input.name !== 'string' ||
      input.name.trim() === '' ||
      ![input.default, input.min, input.max, input.step].every(
        (item) => typeof item === 'number' && Number.isFinite(item),
      ) ||
      (input.min as number) > (input.max as number) ||
      (input.step as number) <= 0 ||
      (input.default as number) < (input.min as number) ||
      (input.default as number) > (input.max as number)
    ) {
      return false
    }
    inputIds.add(input.id)
  }

  if (plots.length === 0) return false
  const plotIds = new Set<string>()
  for (const plot of plots) {
    if (
      !isRecord(plot) ||
      !validId(plot.id) ||
      plotIds.has(plot.id) ||
      typeof plot.name !== 'string' ||
      plot.name.trim() === '' ||
      (plot.type !== 'line' && plot.type !== 'histogram') ||
      typeof plot.color !== 'string' ||
      plot.color.trim() === ''
    ) {
      return false
    }
    plotIds.add(plot.id)
  }
  try {
    const sampleBars: Bar[] = Array.from({ length: 32 }, (_, index) => ({
      time: index * 60_000,
      open: 100 + index,
      high: 102 + index,
      low: 99 + index,
      close: 101 + index,
      volume: 10 + index,
    }))
    const sample = (calculate as IndicatorDefinition['calculate'])(
      sampleBars,
      Object.fromEntries(
        (inputs as IndicatorDefinition['inputs']).map((input) => [
          input.id,
          input.default,
        ]),
      ),
    )
    if (!Array.isArray(sample) || sample.length !== sampleBars.length)
      return false
    return sample.every(
      (point, index) =>
        isRecord(point) &&
        point.time === sampleBars[index]!.time &&
        isRecord(point.values) &&
        [...plotIds].every((id) =>
          Object.prototype.hasOwnProperty.call(point.values, id),
        ) &&
        Object.entries(point.values).every(
          ([id, value]) =>
            plotIds.has(id) &&
            (value === null ||
              (typeof value === 'number' && Number.isFinite(value))),
        ),
    )
  } catch {
    return false
  }
}

/** Returns valid definitions, keeping the first occurrence of each id. */
export function normalizeIndicatorDefinitions(
  definitions: readonly IndicatorDefinition[],
): IndicatorDefinition[] {
  if (!Array.isArray(definitions)) return []
  const result: IndicatorDefinition[] = []
  const ids = new Set<string>()
  for (const definition of definitions as readonly unknown[]) {
    if (!validDefinition(definition) || ids.has(definition.id)) continue
    ids.add(definition.id)
    result.push(definition)
  }
  return result
}

/** Consumer definitions replace built-ins with matching ids; custom duplicates are ignored. */
export function mergeIndicatorDefinitions(
  builtins: readonly IndicatorDefinition[],
  custom: readonly IndicatorDefinition[],
): IndicatorDefinition[] {
  const merged = new Map(
    normalizeIndicatorDefinitions(builtins).map((definition) => [
      definition.id,
      definition,
    ]),
  )
  const seenCustom = new Set<string>()
  for (const definition of custom as readonly unknown[]) {
    if (!validDefinition(definition) || seenCustom.has(definition.id)) continue
    seenCustom.add(definition.id)
    merged.set(definition.id, definition)
  }
  return [...merged.values()]
}

/** Filters unknown definitions and normalizes every configured input. */
export function normalizeIndicatorConfig(
  configs: readonly IndicatorConfig[],
  definitions: readonly IndicatorDefinition[],
): IndicatorConfig[] {
  const byId = new Map(
    normalizeIndicatorDefinitions(definitions).map((definition) => [
      definition.id,
      definition,
    ]),
  )
  if (!Array.isArray(configs)) return []
  const result: IndicatorConfig[] = []
  const instanceIds = new Set<string>()
  for (const config of configs as readonly unknown[]) {
    if (
      !isRecord(config) ||
      !validId(config.instanceId) ||
      instanceIds.has(config.instanceId) ||
      !validId(config.definitionId)
    ) {
      continue
    }
    const definition = byId.get(config.definitionId)
    if (!definition) continue
    const provided = isRecord(config.inputs) ? config.inputs : {}
    const normalized: Record<string, number> = {}
    for (const input of definition.inputs) {
      const value = provided[input.id]
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        normalized[input.id] = input.default
        continue
      }
      const clamped = Math.min(input.max, Math.max(input.min, value))
      const stepped =
        input.min + Math.round((clamped - input.min) / input.step) * input.step
      const precision = Math.max(
        decimalPlaces(input.min),
        decimalPlaces(input.step),
      )
      normalized[input.id] = Number(
        Math.min(input.max, Math.max(input.min, stepped)).toFixed(precision),
      )
    }
    instanceIds.add(config.instanceId)
    result.push({
      instanceId: config.instanceId,
      definitionId: config.definitionId,
      inputs: normalized,
    })
  }
  return result
}

function decimalPlaces(value: number): number {
  const text = value.toString().toLowerCase()
  if (text.includes('e-')) return Number(text.split('e-')[1])
  return text.includes('.') ? text.length - text.indexOf('.') - 1 : 0
}
