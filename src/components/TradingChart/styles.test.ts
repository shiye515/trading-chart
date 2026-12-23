import { beforeEach, describe, expect, it } from 'vitest'
import { STYLES, STYLE_ELEMENT_ID, ensureStyles } from './styles.js'

beforeEach(() => {
  document.getElementById(STYLE_ELEMENT_ID)?.remove()
})

describe('ensureStyles', () => {
  it('injects one style element into the document head', () => {
    ensureStyles()
    const elements = document.querySelectorAll(`#${STYLE_ELEMENT_ID}`)
    expect(elements).toHaveLength(1)
    expect(document.head.contains(elements[0])).toBe(true)
    expect(elements[0].textContent).toBe(STYLES)
  })

  it('does not inject a second copy', () => {
    ensureStyles()
    ensureStyles()
    expect(document.querySelectorAll(`#${STYLE_ELEMENT_ID}`)).toHaveLength(1)
  })

  it('ships every rule the shell relies on', () => {
    for (const selector of [
      '.tc-chart:fullscreen',
      '.tc-snapshot-status',
      '.tc-snapshot-status--error',
      '.tc-chart__top',
      '.tc-chart__left',
      '.tc-chart__plot',
      '.tc-chart__bottom',
      '@container (height < 730px)',
      '@container (width < 680px)',
      '.tc-btn[aria-disabled="true"]',
      '.tc-btn[aria-pressed="true"]',
      '.tc-tip:hover::after',
      '.tc-legend',
      '.tc-legend__field--compact-close',
      '.tc-legend[data-touch-tracking="true"] .tc-legend__field--open',
      '.tc-indicator-legend[data-touch-tracking="true"] .tc-indicator-legend__value',
      '@media (max-width: 600px) and (pointer: coarse)',
      '.tc-menu',
      '.tc-menu__item[aria-checked="true"]',
      '.tc-touch-navigation',
      '.tc-touch-navigation button:focus-visible',
      '.tc-dialog-backdrop',
      '.tc-dialog {',
      '.tc-dialog__tabs',
      '.tc-dialog__empty',
      '.tc-indicator-picker',
      '.tc-indicator-picker__results',
      '.tc-indicator-picker__result',
      '.tc-indicator-picker__result:hover',
      '.tc-indicator-picker__result:focus-visible',
      '.tc-indicator-picker__result span:last-child',
      '.tc-quick-search-dialog',
      '.tc-quick-search__results',
      '.tc-quick-search__group',
      '.tc-quick-search__option[aria-selected="true"]',
      '.tc-timezone-dialog__results',
      ".tc-timezone-dialog__option[aria-pressed='true']",
      '.tc-mark-overlay',
      '.tc-mark-overlay__button',
      ".tc-mark-overlay__button--timescale[data-shape='diamond']",
      '.tc-mark-details',
      '.tc-mark-details__heading button',
      '.tc-object-tree__items',
      ".tc-object-tree__items [role='treeitem'][aria-selected='true']",
      ".tc-object-tree__items [role='treeitem'][data-has-settings='true']",
      '.tc-object-tree__select',
      '.tc-fibonacci-level-editor',
      '.tc-fibonacci-level-editor__row',
      '.tc-fibonacci-level-editor__actions',
    ]) {
      expect(STYLES).toContain(selector)
    }
  })

  it('keeps indicator results themeable and scrollable', () => {
    expect(STYLES).toMatch(
      /\.tc-indicator-picker__results\s*\{[^}]*max-height: min\(420px, 55vh\);[^}]*overflow-y: auto;/s,
    )
    expect(STYLES).toMatch(
      /\.tc-indicator-picker__result:hover,\s*\.tc-indicator-picker__result:focus-visible\s*\{[^}]*background: var\(--tc-hover-color\);/s,
    )
    expect(STYLES).toMatch(
      /\.tc-indicator-picker__result span:last-child\s*\{[^}]*color: var\(--tc-muted-text-color\);/s,
    )
    expect(STYLES).toContain('max-height: min(360px, 45vh);')
  })
})
