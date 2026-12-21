import type { Bar } from '../model.js'

export interface IndicatorInput {
  id: string
  name: string
  default: number
  min: number
  max: number
  step: number
}

export interface IndicatorPlot {
  id: string
  name: string
  type: 'line' | 'histogram'
  color: string
}

export interface IndicatorPoint {
  time: number
  values: Record<string, number | null>
}

/** Optional metadata made available to indicator calculations. */
export interface IndicatorCalculationContext {
  /** Exchange timezone used for session/day boundaries. */
  timeZone?: string
  /** Resolved symbol session schedule, for example `0930-1600:23456`. */
  session?: string
  /** Current chart session mode. */
  sessionMode?: 'regular' | 'extended'
  /** Duration of the displayed bar bucket in milliseconds. */
  intervalDurationMs?: number
}

export interface IndicatorDefinition {
  id: string
  name: string
  shortName: string
  pane: 'overlay' | 'separate'
  inputs: readonly IndicatorInput[]
  plots: readonly IndicatorPlot[]
  calculate: (
    bars: readonly Bar[],
    inputs: Readonly<Record<string, number>>,
    context?: IndicatorCalculationContext,
  ) => readonly IndicatorPoint[]
}

export interface IndicatorConfig {
  instanceId: string
  definitionId: string
  inputs: Record<string, number>
}
