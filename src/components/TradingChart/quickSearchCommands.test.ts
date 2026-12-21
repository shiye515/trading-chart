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
  hasChartData: true,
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
    expect(groups[0]?.commands.map(({ label }) => label)).toContain(
      'Fixed Range Volume Profile',
    )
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

  it('offers Fibonacci drawing tools through fib search', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'fib').map(({ id }) => id),
    ).toEqual([
      'drawing.fibonacciRetracement',
      'drawing.fibonacciFan',
      'drawing.fibonacciTimeZones',
    ])
    expect(
      filterQuickSearchCommands(commands, 'fibonacci').map(({ id }) => id),
    ).toEqual([
      'drawing.fibonacciRetracement',
      'drawing.fibonacciFan',
      'drawing.fibonacciTimeZones',
    ])
  })

  it('offers the Double Top/Bottom pattern by either pattern name', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'double top').map(({ id }) => id),
    ).toEqual(['drawing.doubleTopBottomPattern'])
    expect(
      filterQuickSearchCommands(commands, 'double bottom').map(({ id }) => id),
    ).toEqual(['drawing.doubleTopBottomPattern'])
  })

  it('offers Elliott Impulse Wave by its pattern aliases', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'elliott wave').map(({ id }) => id),
    ).toEqual(['drawing.elliottImpulseWave'])
    expect(
      filterQuickSearchCommands(commands, 'impulse wave').map(({ id }) => id),
    ).toEqual(['drawing.elliottImpulseWave'])
  })

  it('offers Elliott Correction Wave by its pattern aliases', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'elliott correction').map(
        ({ id }) => id,
      ),
    ).toEqual(['drawing.elliottCorrectionWave'])
    expect(
      filterQuickSearchCommands(commands, 'correction wave').map(
        ({ id }) => id,
      ),
    ).toEqual(['drawing.elliottCorrectionWave'])
  })

  it('omits commands whose backing feature is unavailable', () => {
    const commands = createQuickSearchCommands({
      hasDrawings: false,
      layoutStorage: false,
      fullscreen: false,
      snapshot: false,
      clipboardImage: false,
      hasChartData: false,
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
    expect(labels).not.toContain('Export chart data')
    expect(labels).toContain('Ray')
  })

  it('offers CSV export when chart data is available', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'csv').map(({ id }) => id),
    ).toEqual(['function.exportChartData'])
  })

  it('returns no symbol matches and does not consult a Datafeed', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(filterQuickSearchCommands(commands, 'ACME')).toEqual([])
    expect(filterQuickSearchCommands(commands, 'symbol search')).toMatchObject([
      { id: 'function.symbolSearch', category: 'Functions' },
    ])
  })
})
