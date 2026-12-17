import { describe, expect, it } from 'vitest'
import { layoutIndicatorPanes } from './layout.js'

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

  it('keeps a price plot and only allocates panes when there is enough space', () => {
    const layout = layoutIndicatorPanes(100, 5)
    expect(layout.visiblePaneCount).toBe(0)
    expect(layout.priceHeight).toBe(100)
    expect(layoutIndicatorPanes(250, 5).visiblePaneCount).toBeGreaterThan(0)
  })
})
