import { describe, expect, it } from 'vitest'
import {
  createQuickSearchCommands,
  filterQuickSearchCommands,
  groupQuickSearchCommands,
  type QuickSearchAvailability,
} from './quickSearchCommands.js'

const everythingAvailable: QuickSearchAvailability = {
  hasDrawings: true,
  layoutStorage: true,
  fullscreen: true,
  snapshot: true,
  clipboardImage: true,
}

describe('Quick Search command catalog', () => {
  it('groups available commands in the documented category order', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    const groups = groupQuickSearchCommands(commands)
    expect(groups.map(({ category }) => category)).toEqual([
      'Drawings',
      'UI settings',
      'Functions',
    ])
    expect(groups[0]?.commands.map(({ label }) => label)).toContain('Ray')
    expect(groups[1]?.commands.map(({ label }) => label)).toContain(
      'Appearance',
    )
    expect(groups[2]?.commands.map(({ label }) => label)).toContain(
      'Go to date',
    )
  })

  it('filters labels and aliases without case sensitivity', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'RAY').map(({ label }) => label),
    ).toEqual(['Ray'])
    expect(
      filterQuickSearchCommands(commands, 'extended line').map(
        ({ label }) => label,
      ),
    ).toEqual(['Ray'])
    expect(
      filterQuickSearchCommands(commands, 'appearance').map(
        ({ label }) => label,
      ),
    ).toEqual(['Appearance'])
  })

  it('offers Fibonacci retracement through the fib aliases', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(filterQuickSearchCommands(commands, 'fib')).toMatchObject([
      {
        id: 'drawing.fibonacciRetracement',
        category: 'Drawings',
        label: 'Fibonacci retracement',
        action: { type: 'drawing', tool: 'fibonacciRetracement' },
        available: true,
      },
    ])
    expect(
      filterQuickSearchCommands(commands, 'fibonacci').map(({ id }) => id),
    ).toEqual(['drawing.fibonacciRetracement'])
  })

  it('omits commands whose backing feature is unavailable', () => {
    const commands = createQuickSearchCommands({
      hasDrawings: false,
      layoutStorage: false,
      fullscreen: false,
      snapshot: false,
      clipboardImage: false,
    })
    const labels = filterQuickSearchCommands(commands, '').map(
      ({ label }) => label,
    )
    expect(labels).not.toContain('Remove all drawings')
    expect(labels).not.toContain('Save chart layout')
    expect(labels).not.toContain('Chart layouts')
    expect(labels).not.toContain('Toggle full screen')
    expect(labels).not.toContain('Download chart image')
    expect(labels).not.toContain('Copy chart image')
    expect(labels).toContain('Ray')
  })

  it('returns no symbol matches and does not consult a Datafeed', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(filterQuickSearchCommands(commands, 'ACME')).toEqual([])
    expect(filterQuickSearchCommands(commands, 'symbol search')).toMatchObject([
      { id: 'function.symbolSearch', category: 'Functions' },
    ])
  })
})
