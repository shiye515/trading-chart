/**
 * Stylesheet of the chart shell.
 *
 * The component injects this sheet into the document once (see
 * `ensureStyles`), so consumers never have to import a CSS file. Every rule
 * is prefixed with `tc-` and reads its colours from the `--tc-*` custom
 * properties that the root element carries (see `themeVariables`).
 */
export const STYLE_ELEMENT_ID = 'tc-chart-styles'

export const STYLES = `
.tc-chart {
  position: relative;
  container-type: size;
  overflow: clip;
  display: grid;
  grid-template: 38px minmax(0, 1fr) / minmax(0, 1fr);
  width: 100%;
  height: 100%;
  background: var(--tc-frame);
  color: var(--tc-text-color);
  font: 14px/1 var(--tc-font-family);
  -webkit-user-select: none;
  user-select: none;
}
.tc-chart--top-hidden {
  grid-template-rows: minmax(0, 1fr);
}
.tc-chart--top-hidden .tc-chart__body {
  margin-top: 0;
}
.tc-chart:fullscreen {
  width: 100%;
  height: 100%;
}
.tc-chart-grid,
.tc-chart-grid * {
  box-sizing: border-box;
}
.tc-chart-grid {
  position: relative;
  display: grid;
  grid-template-rows: 34px minmax(0, 1fr);
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--tc-frame, #f0f3fa);
  color: var(--tc-text-color, #131722);
  font: 12px/1 var(--tc-font-family, -apple-system, system-ui, sans-serif);
}
.tc-chart-grid__controls {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 6px;
  border-bottom: 1px solid var(--tc-border-color, #d1d4dc);
  background: var(--tc-background, #ffffff);
}
.tc-chart-grid__button {
  min-width: 28px;
  height: 26px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tc-chart-grid__button:hover:not(:disabled),
.tc-chart-grid__button[aria-pressed='true'] {
  background: var(--tc-hover-color, rgba(128, 128, 128, 0.15));
}
.tc-chart-grid__button:focus-visible {
  outline: 2px solid var(--tc-line-color, #2962ff);
  outline-offset: 1px;
}
.tc-chart-grid__button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.tc-chart-grid__panes {
  position: relative;
  display: grid;
  min-width: 0;
  min-height: 0;
  gap: 0;
  padding: 4px;
  overflow: hidden;
}
.tc-chart-grid__panel {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.tc-chart-grid__panes:not([data-layout='single']) .tc-chart-grid__panel {
  grid-template-rows: 28px minmax(0, 1fr);
}
.tc-chart-grid__panel-content {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.tc-chart-grid__panel-content > * {
  width: 100%;
  height: 100%;
}
.tc-chart-grid__panel-toolbar {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: flex-end;
  padding: 2px 6px;
  border-bottom: 1px solid var(--tc-border-color, #d1d4dc);
  background: var(--tc-background, #ffffff);
}
.tc-chart-grid__panel-action {
  min-height: 24px;
  padding: 0 9px;
  border: 1px solid var(--tc-border-color, #d1d4dc);
  border-radius: 4px;
  background: var(--tc-background, rgba(255, 255, 255, 0.94));
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.14);
  color: var(--tc-text-color, #131722);
  font: inherit;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition: opacity 120ms ease;
}
.tc-chart-grid__panel:hover .tc-chart-grid__panel-toolbar,
.tc-chart-grid__panel-toolbar:focus-within {
  background: var(--tc-hover-color, rgba(128, 128, 128, 0.08));
}
.tc-chart-grid__panel:hover .tc-chart-grid__panel-action,
.tc-chart-grid__panel-action:focus-visible,
.tc-chart-grid__panel[data-focused='true'] .tc-chart-grid__panel-action {
  opacity: 1;
  pointer-events: auto;
}
.tc-chart-grid:has(.tc-chart--dark) .tc-chart-grid__panel-action {
  border-color: #434651;
  background: rgba(30, 34, 45, 0.96);
  color: #d1d4dc;
}
.tc-chart-grid:has(.tc-chart--dark) .tc-chart-grid__panel-toolbar {
  border-color: #434651;
  background: #1e222d;
}
.tc-chart-grid__panel-action:hover {
  background: var(--tc-hover-color, rgba(128, 128, 128, 0.15));
}
.tc-chart-grid__panel-action:focus-visible {
  outline: 2px solid var(--tc-line-color, #2962ff);
  outline-offset: 1px;
}
.tc-chart-grid__separator {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
  touch-action: none;
  user-select: none;
}
.tc-chart-grid__separator--columns {
  cursor: col-resize;
}
.tc-chart-grid__separator--rows {
  cursor: row-resize;
}
.tc-chart-grid__separator::before {
  display: block;
  border-radius: 2px;
  background: var(--tc-border-color, #d1d4dc);
  content: '';
}
.tc-chart-grid__separator--columns::before {
  width: 2px;
  height: 100%;
}
.tc-chart-grid__separator--rows::before {
  width: 100%;
  height: 2px;
}
.tc-chart-grid__separator:hover::before,
.tc-chart-grid__separator[data-dragging='true']::before,
.tc-chart-grid__separator:focus-visible::before {
  background: var(--tc-line-color, #2962ff);
}
.tc-chart-grid__separator:focus-visible {
  outline: 2px solid var(--tc-line-color, #2962ff);
  outline-offset: 0;
}
.tc-snapshot-status {
  position: absolute;
  z-index: 5;
  top: 44px;
  right: 8px;
  max-width: min(360px, calc(100% - 16px));
  padding: 7px 10px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
  background: var(--tc-tooltip-background);
  box-shadow: var(--tc-menu-shadow);
  color: var(--tc-tooltip-text-color);
  font-size: 12px;
  line-height: 1.4;
  pointer-events: none;
}
.tc-snapshot-status--error {
  border-color: var(--tc-down-color);
}
.tc-chart *,
.tc-chart *::before,
.tc-chart *::after,
.tc-menu,
.tc-menu * {
  box-sizing: border-box;
}

/* Shell layout */
.tc-chart__top,
.tc-chart__bottom,
.tc-chart__left {
  position: relative;
  z-index: 2;
  background: var(--tc-background);
}
.tc-toolbar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
}
.tc-toolbar__group {
  display: flex;
  min-width: 0;
  align-items: center;
}
.tc-toolbar__replay-status {
  padding: 0 6px;
  color: var(--tc-text-muted);
  font-size: 11px;
  white-space: nowrap;
}
.tc-replay-speed {
  height: 28px;
  margin: 0 3px;
  padding: 0 4px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
  background: var(--tc-background);
  color: var(--tc-text-color);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.tc-replay-speed:focus-visible {
  outline: 1px solid var(--tc-text-color);
  outline-offset: -1px;
}
.tc-chart__top {
  height: 38px;
  padding-right: 4px;
}
.tc-chart__body {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
  margin-top: 4px;
}
.tc-chart__left {
  display: flex;
  flex: none;
  flex-direction: column;
  width: 52px;
  margin-right: 4px;
  padding: 6px 0 20px;
  border-radius: 0 4px 0 0;
}
.tc-chart__left .tc-btn {
  width: 52px;
  padding: 0;
}
.tc-left-group {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.tc-left-group--last {
  margin-top: auto;
}
@container (height < 730px) {
  .tc-chart__left {
    overflow-y: auto;
    scrollbar-width: none;
  }
}
.tc-chart__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
.tc-chart__plot {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  background: var(--tc-background);
}
/* The plotted area: canvases only, so that its image role never hides a
   control that can be operated. */
.tc-chart__stage {
  position: absolute;
  inset: 0;
}
.tc-chart__canvas,
.tc-chart__overlay {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
.tc-chart__overlay {
  touch-action: none;
  cursor: crosshair;
}
.tc-chart__price-alert-announcement {
  position: absolute;
  z-index: 8;
  left: 8px;
  bottom: 8px;
  max-width: min(420px, calc(100% - 16px));
  padding: 6px 9px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
  background: var(--tc-background);
  color: var(--tc-text-color);
  font: 12px var(--tc-font-family);
  pointer-events: none;
}
.tc-chart__history-error,
.tc-chart__connection-error,
.tc-chart__stream-status {
  position: absolute;
  z-index: 9;
  top: 8px;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(560px, calc(100% - 16px));
  padding: 7px 10px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
  background: var(--tc-background);
  color: var(--tc-text-color);
  font: 12px var(--tc-font-family);
  transform: translateX(-50%);
}
.tc-chart__stream-status {
  top: 48px;
}
.tc-chart__history-error button,
.tc-chart__connection-error button,
.tc-chart__stream-status button {
  flex: none;
  padding: 3px 7px;
  border: 1px solid var(--tc-border-color);
  border-radius: 3px;
  background: var(--tc-surface-color);
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tc-chart__history-error button:disabled,
.tc-chart__connection-error button:disabled {
  cursor: progress;
  opacity: 0.65;
}
.tc-chart__history-empty {
  position: absolute;
  z-index: 9;
  top: 8px;
  left: 50%;
  max-width: min(420px, calc(100% - 16px));
  padding: 7px 10px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
  background: var(--tc-background);
  color: var(--tc-text-color);
  font: 12px var(--tc-font-family);
  pointer-events: none;
  transform: translateX(-50%);
}
.tc-indicator-pane-separator {
  position: absolute;
  z-index: 4;
  height: 8px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  cursor: row-resize;
  touch-action: none;
}
.tc-indicator-pane-separator::before {
  position: absolute;
  top: 3px;
  right: 0;
  left: 0;
  height: 1px;
  background: var(--tc-border-color);
  content: '';
  opacity: 0;
}
.tc-indicator-pane-separator:hover::before,
.tc-indicator-pane-separator[data-dragging='true']::before,
.tc-indicator-pane-separator:focus-visible::before {
  height: 2px;
  top: 2px;
  background: var(--tc-axis-minor-color);
  opacity: 1;
}
.tc-indicator-pane-separator:focus-visible {
  outline: 1px solid var(--tc-text-color);
  outline-offset: 1px;
}
.tc-price-scale {
  position: absolute;
  top: 0;
  bottom: 28px;
  right: 0;
  width: 68px;
  padding: 0;
  border: 0;
  background: transparent;
  pointer-events: none;
}
.tc-price-scale[data-side="left"] {
  left: 0;
  right: auto;
}
.tc-price-scale:focus-visible {
  outline: 1px solid var(--tc-text-color);
  outline-offset: -1px;
}
.tc-price-scale:focus-visible::after {
  content: attr(data-tooltip);
  position: absolute;
  top: 50%;
  right: 100%;
  padding: 6px;
  border-radius: 2px;
  background: var(--tc-tooltip-background);
  color: var(--tc-tooltip-text-color);
  white-space: nowrap;
}
.tc-price-scale[data-side="left"]:focus-visible::after {
  left: 100%;
  right: auto;
}
.tc-chart__bottom {
  height: 39px;
  padding: 0 4px 0 8px;
  border-top: 1px solid var(--tc-border-color);
}
.tc-chart__bottom .tc-btn {
  height: 28px;
  min-width: 0;
  padding: 0 6px;
}
.tc-toggle-left {
  position: absolute;
  z-index: 3;
  bottom: 58px;
  left: 46px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 9px;
  height: 27px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0 4px 4px 0;
  background: var(--tc-background);
  color: var(--tc-text-color);
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
}
.tc-toggle-left:hover {
  background: var(--tc-hover-color);
}
.tc-chart__body.is-left-hidden .tc-toggle-left {
  left: 0;
}
.tc-toggle-left > svg {
  display: block;
  width: 6px;
  height: 9px;
}

/* Separators */
.tc-separator {
  flex: none;
  width: 1px;
  height: 28px;
  margin: 0 4px;
  background: var(--tc-border-color);
}
.tc-separator--row {
  width: 28px;
  height: 1px;
  margin: 6px 0;
}

/* Buttons */
.tc-btn {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  height: 38px;
  min-width: 38px;
  margin: 0;
  padding: 0 5px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: inherit;
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
}
.tc-btn::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  border-radius: 6px;
  content: '';
}
.tc-btn:not([aria-disabled="true"]):hover::before {
  background: var(--tc-hover-color);
}
.tc-btn[aria-expanded="true"]::before,
.tc-btn[aria-pressed="true"]::before {
  background: var(--tc-active-color);
}
.tc-btn[aria-disabled="true"] {
  cursor: default;
}
.tc-btn[aria-disabled="true"] .tc-btn__body {
  opacity: 0.5;
}
.tc-btn:focus-visible {
  outline: 1px solid var(--tc-text-color);
  outline-offset: -1px;
}
.tc-btn__body {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.tc-btn__icon {
  display: block;
  flex: none;
  width: 28px;
  height: 28px;
}
.tc-btn__icon > svg {
  display: block;
  width: 100%;
  height: 100%;
}
.tc-btn--symbol {
  padding: 5px 10px 5px 8px;
  text-transform: uppercase;
}
.tc-btn--symbol .tc-btn__body {
  gap: 8px;
}
.tc-btn--symbol .tc-btn__icon {
  width: 18px;
  height: 18px;
}

/* Tooltips: a pseudo-element that fades in after a short delay */
.tc-tip:not(.tc-toggle-left) {
  position: relative;
}
.tc-tip::after {
  position: absolute;
  z-index: 3;
  top: calc(100% + 3px);
  left: 50%;
  height: 24px;
  padding: 0 6px;
  border-radius: 2px;
  background: var(--tc-tooltip-background);
  color: var(--tc-tooltip-text-color);
  font-size: 13px;
  font-weight: 400;
  line-height: 24px;
  text-transform: none;
  white-space: nowrap;
  content: attr(data-tooltip);
  opacity: 0;
  pointer-events: none;
  transform: translateX(-50%);
  transition: opacity 0s linear 0s;
}
.tc-tip[aria-disabled="true"][aria-description]::after {
  content: attr(data-tooltip) ' (' attr(aria-description) ')';
}
.tc-tip:hover::after,
.tc-tip:focus-visible::after {
  opacity: 1;
  transition-delay: 300ms;
}
.tc-toolbar__group--start > .tc-tip::after {
  left: 0;
  transform: none;
}
.tc-toolbar__group--end > .tc-tip::after {
  right: 0;
  left: auto;
  transform: none;
}
.tc-chart__bottom .tc-tip::after {
  bottom: calc(100% + 3px);
  top: auto;
}
.tc-chart__left .tc-tip::after,
.tc-toggle-left.tc-tip::after {
  top: 50%;
  left: calc(100% + 3px);
  transform: translateY(-50%);
}

/* Legend */
.tc-legend {
  position: absolute;
  z-index: 2;
  top: 0;
  left: 0;
  padding: 7px 0 0 9px;
  pointer-events: none;
  font-size: 13px;
}
.tc-indicator-legend {
  position: absolute;
  z-index: 2;
  top: calc(57px + var(--tc-comparison-legend-offset, 0px));
  left: 9px;
  display: grid;
  max-width: calc(100% - 80px);
  gap: 4px;
  pointer-events: auto;
  font-size: 12px;
}
.tc-comparison-legend {
  position: absolute;
  z-index: 2;
  top: 57px;
  left: 9px;
  display: grid;
  max-width: calc(100% - 80px);
  gap: 4px;
  pointer-events: auto;
  font-size: 12px;
}
.tc-comparison-legend__row {
  display: flex;
  min-height: 24px;
  align-items: center;
  gap: 8px;
  padding: 2px 5px;
  background: var(--tc-background);
}
.tc-comparison-legend__swatch {
  width: 12px;
  height: 2px;
  flex: none;
}
.tc-comparison-legend__name {
  font-weight: 600;
}
.tc-comparison-legend__value {
  font-variant-numeric: tabular-nums;
}
.tc-comparison-legend__stream-status,
.tc-comparison-legend__error-status {
  color: var(--tc-muted-text-color);
  font-size: 11px;
}
.tc-comparison-legend__row .tc-comparison-legend__retry {
  min-height: 22px;
  margin-left: 0;
  padding: 0 5px;
  border: 1px solid var(--tc-border-color);
}
.tc-comparison-legend__row button {
  min-height: 22px;
  margin-left: auto;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tc-comparison-legend__row button:hover {
  background: var(--tc-hover-color);
}
.tc-chart__plot.is-axis-left .tc-indicator-legend {
  left: 68px;
}
.tc-chart__plot.is-axis-left .tc-comparison-legend {
  left: 68px;
}
.tc-indicator-legend__row {
  display: flex;
  min-height: 24px;
  align-items: center;
  gap: 8px;
  padding: 2px 5px;
  background: var(--tc-background);
}
.tc-indicator-legend__name {
  font-weight: 600;
}
.tc-indicator-legend__value {
  display: inline-flex;
  gap: 3px;
}
.tc-indicator-legend__label {
  color: var(--tc-muted-text-color);
}
.tc-indicator-legend__row button {
  min-height: 22px;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tc-indicator-legend__row button:hover {
  background: var(--tc-hover-color);
}
.tc-chart__plot.is-axis-left .tc-legend {
  left: 68px;
}
.tc-legend__row {
  display: flex;
  height: 25px;
  align-items: center;
  white-space: nowrap;
}
.tc-legend__title {
  display: flex;
  flex: none;
  align-items: center;
  gap: 5px;
  width: 266px;
  font-size: 16px;
}
@container (width < 850px) {
  .tc-legend {
    max-width: calc(100% - 68px);
  }
  .tc-legend__row {
    height: auto;
    line-height: 22px;
    flex-wrap: wrap;
  }
  .tc-legend__title {
    width: 100%;
  }
  .tc-chart__top .tc-btn {
    min-width: 32px;
    padding-inline: 2px;
  }
}
@container (width < 680px) {
  .tc-toolbar {
    overflow-x: auto;
    scrollbar-width: none;
  }
  .tc-toolbar__group {
    flex: none;
  }
}
.tc-legend__logo {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--tc-text-color);
  color: var(--tc-background);
  font-size: 11px;
  font-weight: 700;
}
.tc-legend__dot {
  color: var(--tc-muted-text-color);
}
.tc-legend__interval {
  height: auto;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  pointer-events: auto;
}
.tc-legend__interval[aria-disabled="true"] {
  cursor: default;
  opacity: 0.5;
}
.tc-legend__interval:focus-visible {
  outline: 1px solid var(--tc-text-color);
  outline-offset: 1px;
}
.tc-legend__field {
  display: inline-flex;
  flex: none;
  width: 61px;
  gap: 5px;
}
.tc-legend__label {
  color: var(--tc-muted-text-color);
}
.tc-legend__field--volume {
  width: auto;
  gap: 7px;
}
.tc-legend__field--compact-close {
  display: none;
}
.tc-legend__row[data-direction="up"] .tc-legend__value {
  color: var(--tc-up-color);
}
.tc-legend__row[data-direction="down"] .tc-legend__value {
  color: var(--tc-down-color);
}

/* Menu */
.tc-menu {
  position: fixed;
  z-index: 1000;
  min-width: 140px;
  margin: 0;
  padding: 10px 0 6px;
  border-radius: 6px;
  background: var(--tc-menu-background);
  box-shadow: var(--tc-menu-shadow);
  color: var(--tc-text-color);
  font: 14px/1 var(--tc-font-family);
  list-style: none;
  text-align: left;
  -webkit-user-select: none;
  user-select: none;
}
.tc-menu--context {
  min-width: 0;
  max-width: calc(100vw - 16px);
  max-height: calc(100vh - 16px);
  overflow: auto;
}
.tc-menu--context .tc-menu__item::before {
  content: '';
  width: 12px;
}
.tc-menu--context .tc-menu__item[aria-checked="true"]::before {
  height: 6px;
  border-bottom: 2px solid currentColor;
  border-left: 2px solid currentColor;
  transform: translateY(-2px) rotate(-45deg);
}
.tc-menu__group {
  margin: 0;
  padding: 0;
  list-style: none;
}
.tc-menu__group + .tc-menu__group {
  margin-top: 11px;
}
.tc-menu__heading {
  display: flex;
  height: 22px;
  align-items: center;
  padding: 0 8px 0 12px;
  color: var(--tc-menu-heading-color);
  font-size: 11px;
  letter-spacing: 0.4px;
  text-transform: uppercase;
}
.tc-menu__item {
  display: flex;
  height: 32px;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  white-space: nowrap;
  cursor: pointer;
}
.tc-menu__group > li:nth-child(2) .tc-menu__item {
  margin-top: 4px;
}
.tc-menu__item:hover,
.tc-menu__item:focus-visible:not([aria-checked="true"]) {
  background: var(--tc-hover-color);
}
.tc-menu__item[aria-checked="true"] {
  background: var(--tc-menu-selected-background);
  color: var(--tc-menu-selected-text-color);
}
.tc-menu__item[aria-disabled="true"] {
  cursor: default;
  opacity: 0.5;
}
.tc-menu__item:focus {
  outline: none;
}
.tc-menu__item:focus-visible {
  outline: 1px solid currentColor;
  outline-offset: -1px;
}

/* Touch-only navigation shown after pressing the chart's time scale. */
.tc-touch-navigation {
  position: absolute;
  z-index: 4;
  right: 72px;
  bottom: 30px;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--tc-border-color);
  border-radius: 6px;
  background: var(--tc-background);
  box-shadow: var(--tc-menu-shadow);
  color: var(--tc-text-color);
}
.tc-touch-navigation button {
  display: inline-flex;
  width: 38px;
  height: 38px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: none;
  color: inherit;
  font: 20px/1 var(--tc-font-family);
  cursor: pointer;
  touch-action: manipulation;
}
.tc-touch-navigation button:hover,
.tc-touch-navigation button:focus-visible {
  background: var(--tc-hover-color);
}
.tc-touch-navigation button:focus-visible {
  outline: 1px solid var(--tc-text-color);
  outline-offset: -1px;
}

/* Dialogs */
.tc-dialog-backdrop {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.4);
  color: var(--tc-text-color);
}
.tc-dialog {
  display: flex;
  width: min(560px, 100%);
  max-height: min(720px, 100%);
  min-height: 180px;
  flex-direction: column;
  overflow: auto;
  border-radius: 8px;
  background: var(--tc-background);
  box-shadow: var(--tc-menu-shadow);
  outline: none;
}
.tc-dialog__header {
  display: flex;
  min-height: 48px;
  flex: none;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px 0 16px;
  border-bottom: 1px solid var(--tc-border-color);
}
.tc-dialog__title {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
}
.tc-dialog__close {
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 24px;
  cursor: pointer;
}
.tc-dialog__close:hover {
  background: var(--tc-hover-color);
}
.tc-dialog__close:focus-visible,
.tc-dialog :focus-visible {
  outline: 2px solid var(--tc-up-color);
  outline-offset: 2px;
}
.tc-dialog__body {
  min-height: 0;
  overflow: auto;
  padding: 16px;
}
.tc-text-annotation-dialog {
  width: min(420px, 100%);
}
.tc-text-annotation-dialog__form {
  display: grid;
  gap: 8px;
}
.tc-text-annotation-dialog__input {
  width: 100%;
  min-height: 120px;
  resize: vertical;
}
.tc-text-annotation-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.tc-text-annotation-dialog__actions button {
  min-height: 32px;
  padding: 4px 10px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tc-text-annotation-dialog__actions button[type='submit'] {
  background: var(--tc-hover-color);
}
.tc-text-annotation-dialog__actions button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.tc-dialog__empty {
  display: grid;
  min-height: 120px;
  place-items: center;
  padding: 20px;
  color: var(--tc-muted-text-color);
  text-align: center;
}
.tc-layout-save {
  display: grid;
  gap: 16px;
}
.tc-layout-save__name {
  display: grid;
  gap: 6px;
  font-size: 13px;
}
.tc-layout-save__name input {
  width: 100%;
  min-height: 36px;
  padding: 6px 9px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
  background: var(--tc-background);
  color: inherit;
  font: inherit;
}
.tc-layout-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.tc-layout-dialog__actions button,
.tc-layout-list__item button,
.tc-indicator-template-dialog__save button,
.tc-indicator-template-list__actions button,
.tc-indicator-template-list__rename button {
  min-height: 32px;
  padding: 5px 10px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tc-layout-dialog__actions button:hover,
.tc-layout-list__item button:hover,
.tc-indicator-template-dialog__save button:hover,
.tc-indicator-template-list__actions button:hover,
.tc-indicator-template-list__rename button:hover {
  background: var(--tc-hover-color);
}
.tc-layout-dialog__actions button:disabled,
.tc-layout-list__item button:disabled,
.tc-indicator-template-dialog__save button:disabled,
.tc-indicator-template-list__actions button:disabled,
.tc-indicator-template-list__rename button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.tc-layout-dialog__error,
.tc-dialog__error {
  color: var(--tc-down-color);
  font-size: 13px;
}
.tc-layout-dialog__empty {
  display: grid;
  min-height: 120px;
  place-items: center;
  color: var(--tc-muted-text-color);
  text-align: center;
}
.tc-layout-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.tc-layout-list__item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 6px;
  padding: 7px 0;
  border-bottom: 1px solid var(--tc-border-color);
}
.tc-layout-list__metadata {
  display: grid;
  min-width: 0;
  gap: 3px;
  overflow-wrap: anywhere;
}
.tc-layout-list__metadata time {
  color: var(--tc-muted-text-color);
  font-size: 12px;
}
.tc-indicator-template-dialog__save {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--tc-border-color);
}
.tc-indicator-template-dialog__hint,
.tc-indicator-template-dialog__status {
  color: var(--tc-muted-text-color);
  font-size: 12px;
}
.tc-indicator-template-dialog__empty {
  display: grid;
  min-height: 80px;
  place-items: center;
  color: var(--tc-muted-text-color);
  text-align: center;
}
.tc-indicator-template-list {
  display: grid;
  gap: 8px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}
.tc-indicator-template-list__item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid var(--tc-border-color);
}
.tc-indicator-template-list__metadata {
  display: grid;
  min-width: 0;
  gap: 3px;
  overflow-wrap: anywhere;
}
.tc-indicator-template-list__metadata span {
  color: var(--tc-muted-text-color);
  font-size: 12px;
}
.tc-indicator-template-list__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.tc-indicator-template-list__rename {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: end;
  gap: 8px;
}
.tc-object-tree__items {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.tc-object-tree__items [role='treeitem'] {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto auto;
  align-items: center;
  border-radius: 4px;
}
.tc-object-tree__items [role='treeitem'][data-has-settings='true'] {
  grid-template-columns: minmax(0, 1fr) auto auto auto auto;
}
.tc-object-tree__items [role='treeitem'][aria-selected='true'] {
  background: var(--tc-hover-color);
}
.tc-object-tree__items button {
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 4px 8px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tc-object-tree__select {
  justify-content: space-between !important;
  text-align: left;
}
.tc-object-tree__items button:hover {
  background: var(--tc-hover-color);
}
.tc-object-tree__text-editor {
  display: grid;
  grid-column: 1 / -1;
  gap: 8px;
  padding: 8px;
  border-top: 1px solid var(--tc-border-color);
}
.tc-object-tree__text-input {
  min-height: 84px;
  resize: vertical;
}
.tc-object-tree__text-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.tc-fibonacci-level-editor {
  display: grid;
  gap: 10px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--tc-border-color);
}
.tc-fibonacci-level-editor__title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}
.tc-fibonacci-level-editor__levels {
  display: grid;
  max-height: min(320px, 45vh);
  gap: 6px;
  overflow: auto;
}
.tc-fibonacci-level-editor__row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));
  align-items: end;
  gap: 8px;
  margin: 0;
  padding: 8px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
}
.tc-fibonacci-level-editor__row legend {
  padding: 0 4px;
  color: var(--tc-muted-text-color);
  font-size: 12px;
}
.tc-fibonacci-level-editor__row label {
  display: grid;
  min-width: 0;
  gap: 3px;
  color: var(--tc-muted-text-color);
  font-size: 11px;
}
.tc-fibonacci-level-editor__row input[type='number'],
.tc-fibonacci-level-editor__row input[type='text'] {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 30px;
  padding: 4px 6px;
  border: 1px solid var(--tc-border-color);
  border-radius: 3px;
  background: var(--tc-background);
  color: var(--tc-text-color);
  font: inherit;
}
.tc-fibonacci-level-editor__row input[type='color'] {
  box-sizing: border-box;
  width: 48px;
  height: 30px;
  padding: 2px;
  border: 1px solid var(--tc-border-color);
  border-radius: 3px;
  background: var(--tc-background);
}
.tc-fibonacci-level-editor__row .tc-fibonacci-level-editor__toggle {
  display: flex;
  min-height: 30px;
  align-items: center;
  gap: 6px;
  color: var(--tc-text-color);
}
.tc-fibonacci-level-editor__row button,
.tc-fibonacci-level-editor__actions button {
  min-height: 30px;
  padding: 4px 8px;
  border: 1px solid var(--tc-border-color);
  border-radius: 3px;
  background: transparent;
  color: var(--tc-text-color);
  font: inherit;
  cursor: pointer;
}
.tc-fibonacci-level-editor__row button:hover,
.tc-fibonacci-level-editor__actions button:hover {
  background: var(--tc-hover-color);
}
.tc-fibonacci-level-editor__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.tc-fibonacci-level-editor__actions button[disabled] {
  cursor: default;
  opacity: 0.5;
}
.tc-fibonacci-level-editor__error {
  margin: 0;
  color: var(--tc-down-color);
  font-size: 12px;
}
.tc-fibonacci-level-editor :focus-visible {
  outline: 1px solid var(--tc-text-color);
  outline-offset: 1px;
}
.tc-timezone-dialog__results {
  display: grid;
  max-height: min(420px, 60vh);
  gap: 2px;
  margin: 12px 0 0;
  padding: 0;
  overflow: auto;
  list-style: none;
}
.tc-timezone-dialog__option {
  width: 100%;
  min-height: 34px;
  padding: 6px 8px;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.tc-timezone-dialog__option:hover,
.tc-timezone-dialog__option[aria-pressed='true'] {
  background: var(--tc-hover-color);
}
.tc-mark-overlay {
  position: absolute;
  z-index: 3;
  inset: 0;
  pointer-events: none;
}
.tc-mark-overlay__button {
  position: absolute;
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  padding: 0;
  border: 1px solid var(--tc-text-color);
  border-radius: 50%;
  background: var(--tc-mark-color);
  color: #fff;
  font: 600 9px/1 -apple-system, system-ui, sans-serif;
  cursor: pointer;
  pointer-events: auto;
  visibility: hidden;
}
.tc-mark-overlay__button:focus-visible {
  outline: 2px solid var(--tc-up-color);
  outline-offset: 2px;
}
.tc-mark-overlay__button:disabled {
  pointer-events: none;
  cursor: default;
}
.tc-mark-overlay__button--timescale[data-shape='square'] {
  border-radius: 2px;
}
.tc-mark-overlay__button--timescale[data-shape='diamond'] {
  clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
}
.tc-mark-overlay__button--timescale[data-shape='triangle'] {
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
}
.tc-mark-details {
  position: fixed;
  z-index: 1100;
  width: min(280px, calc(100vw - 16px));
  max-height: min(240px, calc(100vh - 16px));
  padding: 10px 12px;
  overflow: auto;
  border: 1px solid var(--tc-border-color);
  border-left: 3px solid var(--tc-mark-color);
  border-radius: 5px;
  background: var(--tc-background);
  box-shadow: var(--tc-menu-shadow);
  color: var(--tc-text-color);
  font: 12px var(--tc-font-family);
}
.tc-mark-details[role='tooltip'] {
  pointer-events: none;
}
.tc-mark-details__heading {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tc-mark-details__heading time {
  flex: 1;
  color: var(--tc-muted-text-color);
}
.tc-mark-details__heading button {
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 18px;
  cursor: pointer;
}
.tc-mark-details__heading button:hover {
  background: var(--tc-hover-color);
}
.tc-mark-details__lines {
  display: grid;
  gap: 4px;
  margin: 8px 0 0;
  padding-left: 18px;
}
.tc-quick-search-dialog {
  width: min(480px, 100%);
  max-height: min(640px, 100%);
}
.tc-indicator-picker {
  width: min(480px, 100%);
  max-height: min(640px, 100%);
}
.tc-indicator-picker__results {
  display: grid;
  max-height: min(420px, 55vh);
  gap: 2px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  list-style: none;
}
.tc-indicator-picker__result {
  display: grid;
  width: 100%;
  min-width: 0;
  min-height: 40px;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  border: 0;
  border-radius: 4px;
  appearance: none;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.tc-indicator-picker__result:hover,
.tc-indicator-picker__result:focus-visible {
  background: var(--tc-hover-color);
}
.tc-indicator-picker__result span:first-child {
  min-width: 0;
  overflow-wrap: anywhere;
}
.tc-indicator-picker__result span:last-child {
  color: var(--tc-muted-text-color);
  font-size: 12px;
}
.tc-quick-search__results {
  display: grid;
  max-height: min(420px, 55vh);
  gap: 12px;
  overflow: auto;
}
.tc-quick-search__group {
  display: grid;
  gap: 2px;
}
.tc-quick-search__heading {
  margin: 0;
  padding: 4px 8px;
  color: var(--tc-muted-text-color);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
}
.tc-quick-search__option {
  width: 100%;
  min-height: 36px;
  padding: 7px 10px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.tc-quick-search__option:hover,
.tc-quick-search__option:focus-visible,
.tc-quick-search__option[aria-selected="true"] {
  background: var(--tc-hover-color);
}
.tc-symbol-search__results {
  max-height: min(380px, 55vh);
  margin: 0;
  padding: 0;
  overflow: auto;
  list-style: none;
}
.tc-symbol-search__result {
  display: grid;
  width: 100%;
  grid-template-columns: 110px minmax(120px, 1fr) auto;
  gap: 12px;
  padding: 10px 8px;
  border: 0;
  border-bottom: 1px solid var(--tc-border-color);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.tc-symbol-search__result:hover,
.tc-symbol-search__result:focus-visible {
  background: var(--tc-hover-color);
}
.tc-symbol-search__result span:last-child {
  color: var(--tc-muted-text-color);
}
.tc-dialog__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 12px 0;
}
.tc-dialog__input,
.tc-dialog__select {
  min-height: 34px;
  padding: 4px 8px;
  border: 1px solid var(--tc-border-color);
  border-radius: 4px;
  background: var(--tc-background);
  color: inherit;
  font: inherit;
}
.tc-dialog__tabs {
  display: flex;
  flex: none;
  gap: 4px;
  padding: 8px 12px 0;
  border-bottom: 1px solid var(--tc-border-color);
}
.tc-settings__metadata {
  display: grid;
  gap: 12px;
  margin: 0;
}
.tc-settings__metadata > div {
  display: grid;
  grid-template-columns: minmax(110px, 0.6fr) 1fr;
  gap: 12px;
}
.tc-settings__metadata dt {
  color: var(--tc-muted-text-color);
}
.tc-settings__metadata dd {
  margin: 0;
  overflow-wrap: anywhere;
}
.tc-settings__options {
  display: grid;
  gap: 14px;
}
.tc-settings__options > label {
  display: grid;
  gap: 6px;
}
.tc-settings__options > label:has(input[type="checkbox"]) {
  grid-template-columns: 18px 1fr;
  align-items: center;
}
.tc-dialog__tab {
  min-height: 36px;
  padding: 0 10px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tc-dialog__tab[aria-selected="true"] {
  border-bottom-color: var(--tc-up-color);
}
@media (max-width: 600px) {
  .tc-dialog-backdrop {
    align-items: stretch;
    padding: 8px;
  }
  .tc-dialog {
    width: 100%;
    max-height: 100%;
  }
  .tc-dialog__tabs {
    overflow-x: auto;
  }
  .tc-indicator-picker__results {
    max-height: min(360px, 45vh);
  }
}
@media (max-width: 600px) and (pointer: coarse) {
  .tc-legend__field--open,
  .tc-legend__field--high,
  .tc-legend__field--low,
  .tc-legend__field--volume,
  .tc-indicator-legend__value {
    display: none;
  }
  .tc-legend__field--compact-close {
    display: inline-flex;
  }
  .tc-legend[data-touch-tracking="true"] .tc-legend__field--open,
  .tc-legend[data-touch-tracking="true"] .tc-legend__field--high,
  .tc-legend[data-touch-tracking="true"] .tc-legend__field--low,
  .tc-legend[data-touch-tracking="true"] .tc-legend__field--volume,
  .tc-indicator-legend[data-touch-tracking="true"] .tc-indicator-legend__value {
    display: inline-flex;
  }
  .tc-legend[data-touch-tracking="true"][data-show-ohlc="true"]
    .tc-legend__field--compact-close {
    display: none;
  }
}
`

/**
 * Adds the stylesheet to `document.head`, once per document. Safe to call
 * from every chart instance, and a no-op during server rendering.
 */
export function ensureStyles(): void {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ELEMENT_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ELEMENT_ID
  style.textContent = STYLES
  document.head.appendChild(style)
}
