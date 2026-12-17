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
  ) => readonly IndicatorPoint[]
}

export interface IndicatorConfig {
  instanceId: string
  definitionId: string
  inputs: Record<string, number>
}
