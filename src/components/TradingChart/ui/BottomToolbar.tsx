import type { ReactElement, RefObject } from 'react'
import { RANGE_TABS, type RangeTabId } from '../intervals.js'
import { GoToIcon } from '../icons.js'
import {
  DEFAULT_REPLAY_SPEED,
  REPLAY_SPEEDS,
  type ReplaySpeed,
} from '../replaySpeed.js'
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
  showGoToLatest?: boolean
  onGoToLatest?: () => void
  timezoneRef?: RefObject<HTMLButtonElement | null>
  timezoneLabel?: string
  timezoneDialogOpen?: boolean
  onOpenTimezone?: () => void
  sessionEnabled?: boolean
  sessionMode?: SessionMode
  onSessionModeChange?: (mode: SessionMode) => void
  replayEnabled?: boolean
  replayActive?: boolean
  replaySelecting?: boolean
  replayPlaying?: boolean
  replaySpeed?: ReplaySpeed
  replayPosition?: number
  replayTotal?: number
  onReplayStart?: () => void
  onReplayCancelSelection?: () => void
  onReplayPlayPause?: () => void
  onReplaySpeedChange?: (speed: ReplaySpeed) => void
  onReplayStep?: () => void
  onReplayExit?: () => void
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
  showGoToLatest = false,
  onGoToLatest = () => {},
  timezoneRef,
  timezoneLabel = 'UTC',
  timezoneDialogOpen = false,
  onOpenTimezone,
  sessionEnabled = false,
  sessionMode = 'regular',
  onSessionModeChange = () => {},
  replayEnabled = false,
  replayActive = false,
  replaySelecting = false,
  replayPlaying = false,
  replaySpeed = DEFAULT_REPLAY_SPEED,
  replayPosition = 0,
  replayTotal = 0,
  onReplayStart = () => {},
  onReplayCancelSelection = () => {},
  onReplayPlayPause = () => {},
  onReplaySpeedChange = () => {},
  onReplayStep = () => {},
  onReplayExit = () => {},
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
        {showGoToLatest && (
          <ToolbarButton label="Go to latest bar" onClick={onGoToLatest}>
            Latest
          </ToolbarButton>
        )}
        <span className="tc-separator" aria-hidden="true" />
        {!replayActive && !replaySelecting && (
          <ToolbarButton
            label="Bar Replay"
            disabled={!replayEnabled}
            onClick={onReplayStart}
          >
            Replay
          </ToolbarButton>
        )}
        {replaySelecting && (
          <>
            <span className="tc-toolbar__replay-status" aria-live="polite">
              Click a bar to start replay
            </span>
            <ToolbarButton
              label="Cancel replay selection"
              onClick={onReplayCancelSelection}
            >
              Cancel
            </ToolbarButton>
          </>
        )}
        {replayActive && (
          <>
            <span
              className="tc-toolbar__replay-status"
              aria-label="Replay position"
              aria-live="polite"
            >
              {replayPosition + 1}/{replayTotal}
            </span>
            <select
              className="tc-replay-speed"
              aria-label="Replay speed"
              value={String(replaySpeed)}
              onChange={(event) => {
                const speed = Number(event.currentTarget.value)
                if (REPLAY_SPEEDS.includes(speed as ReplaySpeed))
                  onReplaySpeedChange(speed as ReplaySpeed)
              }}
            >
              {REPLAY_SPEEDS.map((speed) => (
                <option key={speed} value={speed}>
                  {speed}×
                </option>
              ))}
            </select>
            <ToolbarButton
              label={replayPlaying ? 'Pause replay' : 'Play replay'}
              disabled={!replayPlaying && replayPosition >= replayTotal - 1}
              onClick={onReplayPlayPause}
            >
              {replayPlaying ? 'Pause' : 'Play'}
            </ToolbarButton>
            <ToolbarButton
              label="Step one bar"
              disabled={replayPlaying || replayPosition >= replayTotal - 1}
              onClick={onReplayStep}
            >
              Step
            </ToolbarButton>
            <ToolbarButton label="Exit replay" onClick={onReplayExit}>
              Exit
            </ToolbarButton>
          </>
        )}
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
