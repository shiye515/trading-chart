import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  TradingChart,
  DRAWING_TOOL_IDS,
  type ChartBottomToolbarOptions,
  type ChartDrawingToolbarOptions,
  type ChartThemeOverrides,
  type ChartTopToolbarOptions,
  type DrawingTool,
} from '../src/index.js'

const topLabels: Record<keyof ChartTopToolbarOptions, string> = {
  symbolSearch: 'Symbol search',
  compare: 'Compare',
  interval: 'Interval',
  chartStyle: 'Chart style',
  indicators: 'Indicators',
  indicatorTemplates: 'Indicator templates',
  undo: 'Undo',
  redo: 'Redo',
  saveLayout: 'Save layout',
  chartLayouts: 'Saved layouts',
  quickSearch: 'Quick search',
  settings: 'Settings',
  fullscreen: 'Fullscreen',
  snapshot: 'Snapshot',
}

const bottomLabels: Record<keyof ChartBottomToolbarOptions, string> = {
  rangeTabs: 'Range tabs',
  goToDate: 'Go to date',
  goToLatest: 'Go to latest',
  barReplay: 'Bar Replay',
  timezone: 'Timezone',
  session: 'Session filter',
  percentScale: 'Percent scale',
  logScale: 'Log scale',
  autoScale: 'Auto scale',
}

const hiddenTopToolbar = Object.fromEntries(
  Object.keys(topLabels).map((key) => [key, false]),
) as ChartTopToolbarOptions
const hiddenBottomToolbar = Object.fromEntries(
  Object.keys(bottomLabels).map((key) => [key, false]),
) as ChartBottomToolbarOptions

const hiddenDrawingTools = Object.fromEntries(
  DRAWING_TOOL_IDS.map((tool) => [tool, false]),
) as Partial<Record<DrawingTool, boolean>>
const drawingActionLabels: Record<
  keyof Omit<ChartDrawingToolbarOptions, 'tools'>,
  string
> = {
  magnetMode: 'Magnet mode',
  stayInDrawingMode: 'Stay in drawing mode',
  lockAll: 'Lock drawings',
  hideAll: 'Hide drawings',
  removeAll: 'Remove all drawings',
  objectTree: 'Object tree',
  toggleVisibility: 'Collapse button',
}
const hiddenDrawingActions: Required<
  Omit<ChartDrawingToolbarOptions, 'tools'>
> = {
  magnetMode: false,
  stayInDrawingMode: false,
  lockAll: false,
  hideAll: false,
  removeAll: false,
  objectTree: false,
  toggleVisibility: false,
}

function MinimalDemo() {
  const [drawingTools, setDrawingTools] = useState(hiddenDrawingTools)
  const [drawingActions, setDrawingActions] = useState(hiddenDrawingActions)
  const [topToolbar, setTopToolbar] =
    useState<ChartTopToolbarOptions>(hiddenTopToolbar)
  const [bottomToolbar, setBottomToolbar] =
    useState<ChartBottomToolbarOptions>(hiddenBottomToolbar)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [upColor, setUpColor] = useState('#089981')
  const [downColor, setDownColor] = useState('#f23645')
  const [background, setBackground] = useState('#ffffff')
  const [gridColor, setGridColor] = useState('#d5d5d5')
  const [lineColor, setLineColor] = useState('#2962ff')
  const [crosshairColor, setCrosshairColor] = useState('#9598a1')
  const themeOverrides: ChartThemeOverrides = {
    upColor,
    downColor,
    background,
    gridColor,
    lineColor,
    crosshairColor,
  }
  const drawingToolbar: ChartDrawingToolbarOptions = {
    ...drawingActions,
    tools: drawingTools,
  }

  return (
    <main className="demo-shell">
      <header className="demo-header">
        <a className="demo-header__back" href="./">
          ← All demos
        </a>
        <h1>Minimal chart</h1>
        <p className="demo-header__description">
          Enable only the individual chart controls you need.
        </p>
        <a className="demo-header__pc" href="./pc/">
          Full playground
        </a>
      </header>
      <section className="minimal-controls" aria-label="Chart configuration">
        <details className="minimal-controls__details">
          <summary>Individual drawing tools</summary>
          <div className="minimal-controls__details-actions">
            <button
              type="button"
              onClick={() =>
                setDrawingTools(
                  Object.fromEntries(
                    DRAWING_TOOL_IDS.map((tool) => [tool, true]),
                  ) as Partial<Record<DrawingTool, boolean>>,
                )
              }
            >
              Enable all tools
            </button>
            <button
              type="button"
              onClick={() => setDrawingTools(hiddenDrawingTools)}
            >
              Disable all tools
            </button>
          </div>
          <fieldset className="minimal-controls__group">
            <legend>Drawing tools</legend>
            {DRAWING_TOOL_IDS.map((tool) => (
              <label key={tool}>
                <input
                  type="checkbox"
                  checked={drawingTools[tool] === true}
                  onChange={(event) =>
                    setDrawingTools((previous) => ({
                      ...previous,
                      [tool]: event.currentTarget.checked,
                    }))
                  }
                />
                {tool}
              </label>
            ))}
          </fieldset>
          <ToolbarOptionsControl
            title="Drawing actions"
            labels={drawingActionLabels}
            options={drawingActions}
            onToggle={(key) =>
              setDrawingActions((previous) => ({
                ...previous,
                [key]: !previous[key],
              }))
            }
          />
        </details>
        <ToolbarOptionsControl
          title="Top toolbar controls"
          labels={topLabels}
          options={topToolbar}
          onToggle={(key) =>
            setTopToolbar((previous) => ({
              ...previous,
              [key]: previous[key] === false,
            }))
          }
        />
        <ToolbarOptionsControl
          title="Bottom toolbar controls"
          labels={bottomLabels}
          options={bottomToolbar}
          onToggle={(key) =>
            setBottomToolbar((previous) => ({
              ...previous,
              [key]: previous[key] === false,
            }))
          }
        />
        <fieldset className="minimal-controls__group minimal-controls__group--colors">
          <legend>Theme colors</legend>
          <label>
            Theme
            <select
              value={theme}
              onChange={(event) => {
                const nextTheme = event.currentTarget.value as typeof theme
                setTheme(nextTheme)
                setBackground(nextTheme === 'light' ? '#ffffff' : '#0f0f0f')
                setGridColor(nextTheme === 'light' ? '#d5d5d5' : '#3c3c3c')
                setLineColor(nextTheme === 'light' ? '#2962ff' : '#6393ff')
              }}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <ColorControl label="Up" value={upColor} onChange={setUpColor} />
          <ColorControl
            label="Down"
            value={downColor}
            onChange={setDownColor}
          />
          <ColorControl
            label="Background"
            value={background}
            onChange={setBackground}
          />
          <ColorControl
            label="Grid"
            value={gridColor}
            onChange={setGridColor}
          />
          <ColorControl
            label="Line"
            value={lineColor}
            onChange={setLineColor}
          />
          <ColorControl
            label="Crosshair"
            value={crosshairColor}
            onChange={setCrosshairColor}
          />
        </fieldset>
      </section>
      <section className="demo-chart" aria-label="Minimal TradingChart demo">
        <TradingChart
          theme={theme}
          themeOverrides={themeOverrides}
          drawingToolbar={drawingToolbar}
          topToolbar={topToolbar}
          bottomToolbar={bottomToolbar}
        />
      </section>
      <p className="demo-callout">
        Top and bottom controls are independently configurable. A toolbar
        disappears automatically when every option in it is disabled. Drawing
        tools can be filtered by individual <code>DrawingTool</code> id.
      </p>
    </main>
  )
}

function ToolbarOptionsControl<TKey extends string>({
  title,
  labels,
  options,
  onToggle,
}: {
  title: string
  labels: Record<string, string>
  options: Partial<Record<TKey, boolean>>
  onToggle: (key: TKey) => void
}) {
  return (
    <fieldset className="minimal-controls__group">
      <legend>{title}</legend>
      {(Object.keys(labels) as TKey[]).map((key) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={options[key] === true}
            onChange={() => onToggle(key)}
          />
          {labels[key]}
        </label>
      ))}
    </fieldset>
  )
}

function ColorControl({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="minimal-color-control">
      {label}
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        aria-label={`${label} color`}
      />
    </label>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('missing #root element')
createRoot(root).render(
  <StrictMode>
    <MinimalDemo />
  </StrictMode>,
)
