import {
  forwardRef,
  useImperativeHandle,
  useState,
  type ReactElement,
  type RefObject,
} from 'react'
import { NO_VALUE, formatValue } from '../format.js'
import type { ThemeVariables } from '../theme.js'
import type { IndicatorResult } from '../indicators/calculate.js'
import type { IndicatorDefinition } from '../indicators/types.js'
import { Dialog } from './Dialog.js'

export interface IndicatorLegendHandle {
  update: (index: number) => void
}

export interface IndicatorLegendProps {
  indicators: readonly IndicatorResult[]
  barCount: number
  settingsTriggerRef: RefObject<HTMLElement | null>
  onOpenSettings: (instanceId: string) => void
  onRemove: (instanceId: string) => void
  touchTracking?: boolean
}

/** Current values and per-instance controls for active indicator studies. */
export const IndicatorLegend = forwardRef<
  IndicatorLegendHandle,
  IndicatorLegendProps
>(function IndicatorLegend(
  {
    indicators,
    barCount,
    settingsTriggerRef,
    onOpenSettings,
    onRemove,
    touchTracking = false,
  },
  ref,
): ReactElement | null {
  const [index, setIndex] = useState(Math.max(0, barCount - 1))
  const [seen, setSeen] = useState(indicators)
  if (seen !== indicators) {
    setSeen(indicators)
    setIndex(Math.max(0, barCount - 1))
  }
  useImperativeHandle(
    ref,
    () => ({
      update: (next) =>
        setIndex(Math.max(0, Math.min(Math.trunc(next), barCount - 1))),
    }),
    [barCount],
  )
  if (!indicators.length) return null
  return (
    <div
      className="tc-indicator-legend"
      aria-label="Active indicators"
      data-touch-tracking={touchTracking ? 'true' : undefined}
    >
      {indicators.map((indicator) => {
        const point = indicator.points[index]
        return (
          <div
            key={indicator.config.instanceId}
            className="tc-indicator-legend__row"
            role="group"
            aria-label={`${indicator.definition.name} values`}
          >
            <span className="tc-indicator-legend__name">
              {indicator.definition.shortName}
            </span>
            {indicator.definition.id !== 'volumeProfileVisibleRange' &&
              indicator.definition.plots.map((plot) => {
                const value = point?.values[plot.id]
                return (
                  <span key={plot.id} className="tc-indicator-legend__value">
                    <span className="tc-indicator-legend__label">
                      {plot.name}
                    </span>
                    <span>
                      {typeof value === 'number' && Number.isFinite(value)
                        ? formatValue(value)
                        : NO_VALUE}
                    </span>
                  </span>
                )
              })}
            <button
              type="button"
              aria-label={`Settings for ${indicator.definition.name}`}
              onClick={(event) => {
                settingsTriggerRef.current = event.currentTarget
                onOpenSettings(indicator.config.instanceId)
              }}
            >
              Settings
            </button>
            <button
              type="button"
              aria-label={`Remove ${indicator.definition.name}`}
              onClick={() => onRemove(indicator.config.instanceId)}
            >
              Remove
            </button>
          </div>
        )
      })}
    </div>
  )
})

export interface IndicatorSettingsDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  variables: ThemeVariables
  definition: IndicatorDefinition | null
  values: Readonly<Record<string, number>>
  onClose: () => void
  onChange: (values: Record<string, number>) => void
}

/** Edits one indicator instance without changing its definition or its peers. */
export function IndicatorSettingsDialog({
  open,
  triggerRef,
  variables,
  definition,
  values,
  onClose,
  onChange,
}: IndicatorSettingsDialogProps): ReactElement | null {
  if (!definition) return null
  return (
    <Dialog
      open={open}
      title={`${definition.name} settings`}
      triggerRef={triggerRef}
      variables={variables}
      onClose={onClose}
      className="tc-indicator-settings"
    >
      <div className="tc-dialog__body">
        {definition.inputs.map((input) => (
          <label className="tc-dialog__field" key={input.id}>
            <span>{input.name}</span>
            <input
              className="tc-dialog__input"
              type="number"
              min={input.min}
              max={input.max}
              step={input.step}
              value={values[input.id] ?? input.default}
              onChange={(event) => {
                const value = Number(event.currentTarget.value)
                if (Number.isFinite(value))
                  onChange({ ...values, [input.id]: value })
              }}
            />
          </label>
        ))}
      </div>
    </Dialog>
  )
}
