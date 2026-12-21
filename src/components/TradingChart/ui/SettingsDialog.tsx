import { useState, type RefObject } from 'react'
import type { SymbolInfo } from '../datafeed.js'
import type { PriceScaleState } from '../scale.js'
import type { ChartThemeId, ThemeVariables } from '../theme.js'
import { Dialog } from './Dialog.js'

const TABS = ['Symbol', 'Status line', 'Scales', 'Appearance'] as const
export type SettingsTab = (typeof TABS)[number]

export interface SettingsDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  onClose: () => void
  activeTab?: SettingsTab
  onActiveTabChange?: (tab: SettingsTab) => void
  variables: ThemeVariables
  symbol: string
  description: string
  exchange: string
  info: SymbolInfo | null
  showOHLC: boolean
  showChange: boolean
  showVolume: boolean
  showVolumeOverlay: boolean
  showHorizontalGrid: boolean
  showVerticalGrid: boolean
  showLastPriceLine: boolean
  onShowOHLCChange: (show: boolean) => void
  onShowChangeChange: (show: boolean) => void
  onShowVolumeChange: (show: boolean) => void
  onShowVolumeOverlayChange: (show: boolean) => void
  onShowHorizontalGridChange: (show: boolean) => void
  onShowVerticalGridChange: (show: boolean) => void
  onShowLastPriceLineChange: (show: boolean) => void
  priceScale: PriceScaleState
  canLog: boolean
  canRelative: boolean
  onModeChange: (mode: PriceScaleState['mode']) => void
  onToggleAuto: () => void
  onInvert: () => void
  onMoveSide: () => void
  theme: ChartThemeId
  onThemeChange: (theme: ChartThemeId) => void
}

export function SettingsDialog(props: SettingsDialogProps) {
  const [localTab, setLocalTab] = useState<SettingsTab>('Symbol')
  const tab = props.activeTab ?? localTab
  const setTab = (next: SettingsTab) => {
    if (props.activeTab === undefined) setLocalTab(next)
    props.onActiveTabChange?.(next)
  }
  const selectTab = (index: number) =>
    setTab(TABS[(index + TABS.length) % TABS.length]!)
  return (
    <Dialog
      open={props.open}
      title="Chart settings"
      triggerRef={props.triggerRef}
      onClose={props.onClose}
      variables={props.variables}
      className="tc-settings-dialog"
    >
      <div
        className="tc-dialog__tabs"
        role="tablist"
        aria-label="Chart settings"
      >
        {TABS.map((item, index) => (
          <button
            key={item}
            type="button"
            role="tab"
            id={`tc-settings-tab-${index}`}
            aria-selected={tab === item}
            aria-controls="tc-settings-panel"
            className="tc-dialog__tab"
            onClick={() => setTab(item)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') {
                event.preventDefault()
                selectTab(index + 1)
                document
                  .getElementById(
                    `tc-settings-tab-${(index + 1) % TABS.length}`,
                  )
                  ?.focus()
              } else if (event.key === 'ArrowLeft') {
                event.preventDefault()
                const next = (index - 1 + TABS.length) % TABS.length
                selectTab(next)
                document.getElementById(`tc-settings-tab-${next}`)?.focus()
              }
            }}
          >
            {item}
          </button>
        ))}
      </div>
      <section
        id="tc-settings-panel"
        role="tabpanel"
        aria-labelledby={`tc-settings-tab-${TABS.indexOf(tab)}`}
        className="tc-dialog__body"
      >
        {tab === 'Symbol' && (
          <dl className="tc-settings__metadata">
            <div>
              <dt>Symbol</dt>
              <dd>{props.symbol}</dd>
            </div>
            <div>
              <dt>Description</dt>
              <dd>{props.description || '—'}</dd>
            </div>
            <div>
              <dt>Exchange</dt>
              <dd>{props.exchange || '—'}</dd>
            </div>
            {props.info && (
              <>
                <div>
                  <dt>Timezone</dt>
                  <dd>{props.info.timezone}</dd>
                </div>
                <div>
                  <dt>Session</dt>
                  <dd>{props.info.session}</dd>
                </div>
              </>
            )}
          </dl>
        )}
        {tab === 'Status line' && (
          <div className="tc-settings__options">
            <label>
              <input
                type="checkbox"
                checked={props.showOHLC}
                onChange={(event) =>
                  props.onShowOHLCChange(event.currentTarget.checked)
                }
              />{' '}
              Show OHLC values
            </label>
            <label>
              <input
                type="checkbox"
                checked={props.showChange}
                onChange={(event) =>
                  props.onShowChangeChange(event.currentTarget.checked)
                }
              />{' '}
              Show change and percentage
            </label>
            <label>
              <input
                type="checkbox"
                checked={props.showVolume}
                onChange={(event) =>
                  props.onShowVolumeChange(event.currentTarget.checked)
                }
              />{' '}
              Show volume
            </label>
            <label>
              <input
                type="checkbox"
                checked={props.showVolumeOverlay}
                onChange={(event) =>
                  props.onShowVolumeOverlayChange(event.currentTarget.checked)
                }
              />{' '}
              Show volume bars in price plot
            </label>
          </div>
        )}
        {tab === 'Scales' && (
          <div className="tc-settings__options">
            <label>
              <input
                type="checkbox"
                checked={!props.priceScale.manualRange}
                onChange={props.onToggleAuto}
              />{' '}
              Auto scale
            </label>
            <label>
              <input
                type="checkbox"
                checked={props.priceScale.inverted}
                onChange={props.onInvert}
              />{' '}
              Invert scale
            </label>
            <label>
              <input
                type="checkbox"
                checked={props.showLastPriceLine}
                onChange={(event) =>
                  props.onShowLastPriceLineChange(event.currentTarget.checked)
                }
              />{' '}
              Show last price line
            </label>
            <label>
              Price scale mode
              <select
                className="tc-dialog__select"
                value={props.priceScale.mode}
                onChange={(event) =>
                  props.onModeChange(
                    event.currentTarget.value as PriceScaleState['mode'],
                  )
                }
              >
                <option value="regular">Regular</option>
                <option value="percent" disabled={!props.canRelative}>
                  Percent
                </option>
                <option value="indexed100" disabled={!props.canRelative}>
                  Indexed to 100
                </option>
                <option value="log" disabled={!props.canLog}>
                  Logarithmic
                </option>
              </select>
            </label>
            <button type="button" onClick={props.onMoveSide}>
              Move scale to{' '}
              {props.priceScale.side === 'left' ? 'right' : 'left'}
            </button>
          </div>
        )}
        {tab === 'Appearance' && (
          <div className="tc-settings__options" role="group" aria-label="Theme">
            <button
              type="button"
              aria-pressed={props.theme === 'light'}
              onClick={() => props.onThemeChange('light')}
            >
              Light
            </button>
            <button
              type="button"
              aria-pressed={props.theme === 'dark'}
              onClick={() => props.onThemeChange('dark')}
            >
              Dark
            </button>
            <label>
              <input
                type="checkbox"
                checked={props.showHorizontalGrid}
                onChange={(event) =>
                  props.onShowHorizontalGridChange(event.currentTarget.checked)
                }
              />{' '}
              Show horizontal grid lines
            </label>
            <label>
              <input
                type="checkbox"
                checked={props.showVerticalGrid}
                onChange={(event) =>
                  props.onShowVerticalGridChange(event.currentTarget.checked)
                }
              />{' '}
              Show vertical grid lines
            </label>
          </div>
        )}
      </section>
    </Dialog>
  )
}
