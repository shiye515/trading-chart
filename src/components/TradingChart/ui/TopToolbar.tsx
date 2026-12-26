import { useRef, type ReactElement, type RefObject } from 'react'
import type { Datafeed, SymbolSearchResult } from '../datafeed.js'
import type { Interval } from '../intervals.js'
import type { ChartStyle } from '../seriesStyles.js'
import type { ThemeVariables } from '../theme.js'
import {
  DEFAULT_TOP_TOOLBAR_OPTIONS,
  type ChartTopToolbarOptions,
} from '../toolbarOptions.js'
import type { FullscreenController } from '../useFullscreen.js'
import type {
  IndicatorConfig,
  IndicatorDefinition,
} from '../indicators/types.js'
import type {
  IndicatorTemplateRecord,
  IndicatorTemplateStorage,
} from '../indicatorTemplates.js'
import {
  CompareIcon,
  ExitFullscreenIcon,
  FullscreenIcon,
  IndicatorsIcon,
  LayoutsIcon,
  QuickSearchIcon,
  RedoIcon,
  SaveIcon,
  SearchIcon,
  SettingsIcon,
  TemplatesIcon,
  UndoIcon,
} from '../icons.js'
import { IntervalMenu } from './IntervalMenu.js'
import { StyleMenu } from './StyleMenu.js'
import { ToolbarButton } from './ToolbarButton.js'
import { SymbolSearchDialog } from './SymbolSearchDialog.js'
import { IndicatorPickerDialog } from './IndicatorPickerDialog.js'
import { IndicatorTemplatesDialog } from './IndicatorTemplatesDialog.js'
import { SnapshotMenu } from './SnapshotMenu.js'

export type ChartDialogId =
  | 'symbol'
  | 'compare'
  | 'indicators'
  | 'indicatorTemplates'
  | 'settings'
  | 'objectTree'
  | 'textAnnotation'
  | 'goTo'
  | 'indicatorSettings'
  | 'timezone'
  | 'saveLayout'
  | 'chartLayouts'
  | 'priceAlerts'
  | 'quickSearch'
  | null

export interface TopToolbarProps {
  /** Ticker shown on the first button. */
  symbol: string
  datafeed?: Datafeed
  onSymbolSelect: (symbol: SymbolSearchResult) => void
  onCompareSelect: (symbol: SymbolSearchResult) => void
  settingsRef: RefObject<HTMLButtonElement | null>
  saveLayoutRef: RefObject<HTMLButtonElement | null>
  chartLayoutsRef: RefObject<HTMLButtonElement | null>
  quickSearchRef: RefObject<HTMLButtonElement | null>
  activeDialog: ChartDialogId
  onDialogChange: (dialog: ChartDialogId) => void
  onQuickSearchOpen: (returnFocus: HTMLElement | null) => void
  layoutStorageAvailable: boolean
  snapshotAvailable: boolean
  clipboardImageAvailable: boolean
  onSnapshotDownload: () => void
  onSnapshotCopy: () => void
  interval: Interval
  onIntervalSelect: (interval: Interval) => void
  intervalDisabled: boolean
  chartStyle: ChartStyle
  onChartStyleSelect: (style: ChartStyle) => void
  indicatorDefinitions: readonly IndicatorDefinition[]
  onAddIndicator: (definitionId: string) => void
  indicatorTemplateStorage: IndicatorTemplateStorage | null
  indicatorConfigs: readonly IndicatorConfig[]
  onApplyIndicatorTemplate: (template: IndicatorTemplateRecord) => void
  variables: ThemeVariables
  fullscreen: FullscreenController
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  options?: ChartTopToolbarOptions
}

/** The toolbar above the chart. */
export function TopToolbar({
  symbol,
  datafeed,
  onSymbolSelect,
  onCompareSelect,
  settingsRef,
  activeDialog,
  onDialogChange,
  saveLayoutRef,
  chartLayoutsRef,
  quickSearchRef,
  layoutStorageAvailable,
  snapshotAvailable,
  clipboardImageAvailable,
  onSnapshotDownload,
  onSnapshotCopy,
  onQuickSearchOpen,
  interval,
  onIntervalSelect,
  intervalDisabled,
  chartStyle,
  onChartStyleSelect,
  indicatorDefinitions,
  onAddIndicator,
  indicatorTemplateStorage,
  indicatorConfigs,
  onApplyIndicatorTemplate,
  variables,
  fullscreen,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  options = DEFAULT_TOP_TOOLBAR_OPTIONS,
}: TopToolbarProps): ReactElement {
  const symbolRef = useRef<HTMLButtonElement>(null)
  const compareRef = useRef<HTMLButtonElement>(null)
  const indicatorRef = useRef<HTMLButtonElement>(null)
  const indicatorTemplatesRef = useRef<HTMLButtonElement>(null)
  const hasPrimaryControls =
    options.symbolSearch ||
    options.compare ||
    options.interval ||
    options.chartStyle ||
    options.indicators ||
    options.indicatorTemplates
  const hasHistoryControls = options.undo || options.redo
  const hasLayoutControls = options.saveLayout || options.chartLayouts
  const hasUtilityControls =
    options.quickSearch ||
    options.settings ||
    options.fullscreen ||
    options.snapshot
  return (
    <>
      <div className="tc-chart__top tc-toolbar">
        {(hasPrimaryControls || hasHistoryControls) && (
          <div className="tc-toolbar__group tc-toolbar__group--start">
            {options.symbolSearch && (
              <ToolbarButton
                ref={symbolRef}
                label="Symbol search"
                icon={<SearchIcon />}
                className="tc-btn--symbol"
                onClick={() => onDialogChange('symbol')}
              >
                {symbol}
              </ToolbarButton>
            )}
            {options.compare && (
              <ToolbarButton
                ref={compareRef}
                label="Compare"
                icon={<CompareIcon />}
                disabled={!datafeed}
                unavailableHint="Requires a connected datafeed"
                aria-haspopup="dialog"
                aria-expanded={activeDialog === 'compare'}
                onClick={() => onDialogChange('compare')}
              />
            )}
            {options.interval && (
              <IntervalMenu
                interval={interval}
                onSelect={onIntervalSelect}
                disabled={intervalDisabled}
                variant="toolbar"
                variables={variables}
              />
            )}
            {options.chartStyle && (
              <StyleMenu
                chartStyle={chartStyle}
                onSelect={onChartStyleSelect}
                variables={variables}
              />
            )}
            {options.indicators && (
              <ToolbarButton
                ref={indicatorRef}
                label="Indicators"
                icon={<IndicatorsIcon />}
                onClick={() => onDialogChange('indicators')}
              >
                Indicators
              </ToolbarButton>
            )}
            {options.indicatorTemplates && (
              <ToolbarButton
                ref={indicatorTemplatesRef}
                label="Indicator templates"
                icon={<TemplatesIcon />}
                disabled={!indicatorTemplateStorage}
                unavailableHint="Indicator template storage is unavailable"
                aria-haspopup="dialog"
                aria-expanded={activeDialog === 'indicatorTemplates'}
                onClick={() => onDialogChange('indicatorTemplates')}
              />
            )}
            {hasPrimaryControls && hasHistoryControls && (
              <span className="tc-separator" aria-hidden="true" />
            )}
            {options.undo && (
              <ToolbarButton
                label="Undo"
                icon={<UndoIcon />}
                disabled={!canUndo}
                unavailableHint="Nothing to undo"
                onClick={onUndo}
              />
            )}
            {options.redo && (
              <ToolbarButton
                label="Redo"
                icon={<RedoIcon />}
                disabled={!canRedo}
                unavailableHint="Nothing to redo"
                onClick={onRedo}
              />
            )}
          </div>
        )}
        {(hasLayoutControls || hasUtilityControls) && (
          <div className="tc-toolbar__group tc-toolbar__group--end">
            {options.saveLayout && (
              <ToolbarButton
                ref={saveLayoutRef}
                label="Save chart layout"
                icon={<SaveIcon />}
                disabled={!layoutStorageAvailable}
                onClick={() => onDialogChange('saveLayout')}
              >
                Save
              </ToolbarButton>
            )}
            {options.chartLayouts && (
              <ToolbarButton
                ref={chartLayoutsRef}
                label="Chart layouts"
                icon={<LayoutsIcon />}
                disabled={!layoutStorageAvailable}
                onClick={() => onDialogChange('chartLayouts')}
              />
            )}
            {hasLayoutControls && hasUtilityControls && (
              <span className="tc-separator" aria-hidden="true" />
            )}
            {options.quickSearch && (
              <ToolbarButton
                ref={quickSearchRef}
                label="Quick search"
                icon={<QuickSearchIcon />}
                aria-haspopup="dialog"
                aria-expanded={activeDialog === 'quickSearch'}
                onClick={() => onQuickSearchOpen(quickSearchRef.current)}
              />
            )}
            {options.settings && (
              <ToolbarButton
                ref={settingsRef}
                label="Settings"
                icon={<SettingsIcon />}
                onClick={() => onDialogChange('settings')}
              />
            )}
            {options.fullscreen && (
              <ToolbarButton
                label={
                  fullscreen.isFullscreen
                    ? 'Exit full screen'
                    : 'Enter full screen'
                }
                icon={
                  fullscreen.isFullscreen ? (
                    <ExitFullscreenIcon />
                  ) : (
                    <FullscreenIcon />
                  )
                }
                disabled={!fullscreen.supported}
                onClick={fullscreen.toggle}
              />
            )}
            {options.snapshot && (
              <SnapshotMenu
                canvasAvailable={snapshotAvailable}
                clipboardAvailable={clipboardImageAvailable}
                variables={variables}
                onDownload={onSnapshotDownload}
                onCopy={onSnapshotCopy}
              />
            )}
          </div>
        )}
      </div>
      <SymbolSearchDialog
        open={activeDialog === 'symbol'}
        triggerRef={symbolRef}
        datafeed={datafeed}
        variables={variables}
        onClose={() => onDialogChange(null)}
        onSelect={(result) => {
          onSymbolSelect(result)
          onDialogChange(null)
        }}
      />
      <SymbolSearchDialog
        open={activeDialog === 'compare'}
        triggerRef={compareRef}
        datafeed={datafeed}
        variables={variables}
        dialogTitle="Compare symbols"
        searchLabel="Search comparison symbols"
        onClose={() => onDialogChange(null)}
        onSelect={(result) => {
          onCompareSelect(result)
          onDialogChange(null)
        }}
      />
      <IndicatorTemplatesDialog
        open={activeDialog === 'indicatorTemplates'}
        triggerRef={indicatorTemplatesRef}
        storage={indicatorTemplateStorage}
        activeIndicators={indicatorConfigs}
        definitions={indicatorDefinitions}
        variables={variables}
        onClose={() => onDialogChange(null)}
        onApply={onApplyIndicatorTemplate}
      />
      <IndicatorPickerDialog
        open={activeDialog === 'indicators'}
        triggerRef={indicatorRef}
        variables={variables}
        definitions={indicatorDefinitions}
        onClose={() => onDialogChange(null)}
        onAdd={(id) => {
          onAddIndicator(id)
          onDialogChange(null)
        }}
      />
    </>
  )
}
