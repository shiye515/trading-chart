import type { ReactElement, RefObject } from 'react'
import { RANGE_TABS, type RangeTabId } from '../intervals.js'
import { GoToIcon } from '../icons.js'
import type { PriceScaleControls } from './PriceScaleMenu.js'
import { ToolbarButton } from './ToolbarButton.js'
import { SessionMenu } from './SessionMenu.js'
import type { SessionMode } from '../sessions.js'
import type { ThemeVariables } from '../theme.js'

export interface BottomToolbarProps extends PriceScaleControls {
  /** Range tab the chart currently shows, if any. */
  activeRange: RangeTabId | null
  onRangeSelect: (tab: RangeTabId) => void
  /** Disables the range tabs and the Go to button. */
  rangesDisabled: boolean
  goToRef?: RefObject<HTMLButtonElement | null>
  onOpenGoTo?: () => void
  timezoneRef?: RefObject<HTMLButtonElement | null>
  timezoneLabel?: string
  timezoneDialogOpen?: boolean
  onOpenTimezone?: () => void
  sessionEnabled?: boolean
  sessionMode?: SessionMode
  onSessionModeChange?: (mode: SessionMode) => void
  variables?: ThemeVariables
}

/** Time ranges on the left, price scale switches on the right. */
export function BottomToolbar({
  activeRange,
  onRangeSelect,
  rangesDisabled,
  priceScale,
  canLog,
  canRelative,
  onModeChange,
  onToggleAuto,
  goToRef,
  onOpenGoTo,
  timezoneRef,
  timezoneLabel = 'UTC',
  timezoneDialogOpen = false,
  onOpenTimezone,
  sessionEnabled = false,
  sessionMode = 'regular',
  onSessionModeChange = () => {},
  variables,
}: BottomToolbarProps): ReactElement {
  return (
    <div className="tc-chart__bottom tc-toolbar">
      <div className="tc-toolbar__group tc-toolbar__group--start">
        {RANGE_TABS.map((tab) => (
          <ToolbarButton
            key={tab.id}
            label={tab.tooltip}
            active={tab.id === activeRange}
            disabled={rangesDisabled}
            onClick={() => onRangeSelect(tab.id)}
          >
            {tab.label}
          </ToolbarButton>
        ))}
        <span className="tc-separator" aria-hidden="true" />
        <ToolbarButton
          ref={goToRef}
          label="Go to"
          icon={<GoToIcon />}
          onClick={onOpenGoTo}
        />
      </div>
      <div className="tc-toolbar__group tc-toolbar__group--end">
        <ToolbarButton
          ref={timezoneRef}
          label="Timezone"
          aria-haspopup="dialog"
          aria-expanded={timezoneDialogOpen}
          onClick={onOpenTimezone}
        >
          {timezoneLabel}
        </ToolbarButton>
        {variables && (
          <SessionMenu
            enabled={sessionEnabled}
            mode={sessionMode}
            variables={variables}
            onSelect={onSessionModeChange}
          />
        )}
        <span className="tc-separator" aria-hidden="true" />
        <ToolbarButton
          label="Percent scale"
          disabled={!canRelative}
          unavailableHint="Requires a positive reference price"
          aria-pressed={priceScale.mode === 'percent'}
          onClick={() =>
            onModeChange(priceScale.mode === 'percent' ? 'regular' : 'percent')
          }
        >
          %
        </ToolbarButton>
        <ToolbarButton
          label="Log scale"
          disabled={!canLog}
          unavailableHint="Requires positive prices"
          aria-pressed={priceScale.mode === 'log'}
          onClick={() =>
            onModeChange(priceScale.mode === 'log' ? 'regular' : 'log')
          }
        >
          log
        </ToolbarButton>
        <ToolbarButton
          label="Auto scale"
          aria-pressed={priceScale.manualRange === null}
          onClick={onToggleAuto}
        >
          auto
        </ToolbarButton>
      </div>
    </div>
  )
}
