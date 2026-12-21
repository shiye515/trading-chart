import { describe, expect, it } from 'vitest'
import { layoutIndicatorPanes, resizeIndicatorPaneHeights } from './layout.js'
import {
  AVERAGE_TRUE_RANGE,
  COMMODITY_CHANNEL_INDEX,
  MONEY_FLOW_INDEX,
  ON_BALANCE_VOLUME,
  RATE_OF_CHANGE,
  STOCHASTIC,
  VOLUME,
} from './builtins.js'

describe('layoutIndicatorPanes', () => {
  it('leaves the full plot to price when no separate studies are active', () => {
    expect(layoutIndicatorPanes(500, 0)).toEqual({
      priceHeight: 500,
      panes: [],
      visiblePaneCount: 0,
    })
  })

  it('allocates one and several stacked panes within the available height', () => {
    const one = layoutIndicatorPanes(520, 1)
    const many = layoutIndicatorPanes(520, 3)
    expect(one.visiblePaneCount).toBe(1)
    expect(many.visiblePaneCount).toBe(3)
    expect(one.priceHeight).toBeGreaterThan(120)
    expect(many.priceHeight).toBeGreaterThanOrEqual(120)
    expect(many.panes[0]!.top).toBeGreaterThan(many.priceHeight)
    for (let i = 1; i < many.panes.length; i++)
      expect(many.panes[i]!.top).toBeGreaterThanOrEqual(
        many.panes[i - 1]!.top + many.panes[i - 1]!.height + 4,
      )
    expect(
      many.panes.at(-1)!.top + many.panes.at(-1)!.height,
    ).toBeLessThanOrEqual(520)
  })

  it('uses saved height ratios while keeping the price and pane bounds', () => {
    const layout = layoutIndicatorPanes(520, 2, [0.1, 0.25])
    expect(layout.panes.map(({ height }) => height)).toEqual([52, 130])
    expect(layout.priceHeight).toBe(330)

    const constrained = layoutIndicatorPanes(250, 2, [0.8, 0.8])
    expect(constrained.priceHeight).toBeGreaterThanOrEqual(120)
    expect(constrained.panes.map(({ height }) => height)).toEqual([61, 61])
  })

  it('falls back to equal panes for invalid or mismatched ratios', () => {
    const equal = layoutIndicatorPanes(520, 2)
    expect(layoutIndicatorPanes(520, 2, [Number.NaN, 0.2])).toEqual(equal)
    expect(layoutIndicatorPanes(520, 2, [0.2])).toEqual(equal)
  })

  it('resizes only adjacent panes and clamps both splitter kinds', () => {
    expect(resizeIndicatorPaneHeights([100, 100, 100], 0, 20, 500)).toEqual([
      80, 100, 100,
    ])
    expect(resizeIndicatorPaneHeights([80, 70, 100], 1, 20, 500)).toEqual([
      100, 50, 100,
    ])
    expect(resizeIndicatorPaneHeights([48, 100], 0, 100, 300)).toEqual([
      48, 100,
    ])
    expect(resizeIndicatorPaneHeights([100, 100], 1, 100, 300)).toEqual([
      140, 60,
    ])
  })

  it('keeps a price plot and only allocates panes when there is enough space', () => {
    const layout = layoutIndicatorPanes(100, 5)
    expect(layout.visiblePaneCount).toBe(0)
    expect(layout.priceHeight).toBe(100)
    expect(layoutIndicatorPanes(250, 5).visiblePaneCount).toBeGreaterThan(0)
  })

  it('places Volume in a separate pane that stacks with other studies', () => {
    expect(VOLUME.pane).toBe('separate')
    expect(STOCHASTIC.pane).toBe('separate')
    expect(AVERAGE_TRUE_RANGE.pane).toBe('separate')
    expect(COMMODITY_CHANNEL_INDEX.pane).toBe('separate')
    expect(RATE_OF_CHANGE.pane).toBe('separate')
    expect(MONEY_FLOW_INDEX.pane).toBe('separate')
    expect(ON_BALANCE_VOLUME.pane).toBe('separate')
    const layout = layoutIndicatorPanes(520, 2)
    expect(layout.visiblePaneCount).toBe(2)
    expect(layout.panes[1]!.top).toBeGreaterThan(
      layout.panes[0]!.top + layout.panes[0]!.height,
    )
  })
})
