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
      'drawing.fibonacciArcs',
      'drawing.fibonacciCircles',
      'drawing.fibonacciSpiral',
      'drawing.fibonacciWedge',
      'drawing.fibonacciChannel',
      'drawing.fibonacciTimeZones',
    ])
    expect(
      filterQuickSearchCommands(commands, 'fibonacci').map(({ id }) => id),
    ).toEqual([
      'drawing.fibonacciRetracement',
      'drawing.fibonacciFan',
      'drawing.fibonacciArcs',
      'drawing.fibonacciCircles',
      'drawing.fibonacciSpiral',
      'drawing.fibonacciWedge',
      'drawing.fibonacciChannel',
      'drawing.fibonacciTimeZones',
    ])
  })

  it('offers Gann Fan through Gann search aliases', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'gann').map(({ id }) => id),
    ).toEqual(['drawing.gannBox', 'drawing.gannFan'])
    expect(
      filterQuickSearchCommands(commands, 'gann angles').map(({ id }) => id),
    ).toEqual(['drawing.gannFan'])
  })

  it('offers Gann Box through its grid alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'gann box').map(({ id }) => id),
    ).toEqual(['drawing.gannBox'])
    expect(
      filterQuickSearchCommands(commands, 'gann grid').map(({ id }) => id),
    ).toEqual(['drawing.gannBox'])
  })

  it('offers Fibonacci Arcs through its arc alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'arcs').map(({ id }) => id),
    ).toEqual(['drawing.fibonacciArcs'])
  })

  it('offers Fibonacci Circles through its circle alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'circles').map(({ id }) => id),
    ).toEqual(['drawing.fibonacciCircles'])
  })

  it('offers Fibonacci Spiral through its spiral alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'spiral').map(({ id }) => id),
    ).toEqual(['drawing.fibonacciSpiral'])
  })

  it('offers Fibonacci Wedge through its wedge alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'wedge').map(({ id }) => id),
    ).toEqual(['drawing.fibonacciWedge'])
  })

  it('offers Brush through its freehand alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'freehand').map(({ id }) => id),
    ).toEqual(['drawing.brush'])
  })

  it('offers Highlighter through its highlight alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'highlight').map(({ id }) => id),
    ).toEqual(['drawing.highlighter'])
  })

  it('offers Callout through its label leader alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'label leader').map(({ id }) => id),
    ).toEqual(['drawing.callout'])
  })

  it('offers Price Label through its price tag alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'price tag').map(({ id }) => id),
    ).toEqual(['drawing.priceLabel'])
  })

  it('offers Price Note through its annotated price alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'price note').map(({ id }) => id),
    ).toEqual(['drawing.priceNote'])
  })

  it('offers Arrow line through its directional arrow alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'arrow line').map(({ id }) => id),
    ).toEqual(['drawing.arrowLine'])
  })

  it('offers Polyline through its path alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'path').map(({ id }) => id),
    ).toContain('drawing.polyline')
  })

  it('offers Curve through its quadratic alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'quadratic curve').map(
        ({ id }) => id,
      ),
    ).toEqual(['drawing.curve'])
  })

  it('offers Double Curve through its paired curve alias', () => {
    const commands = createQuickSearchCommands(everythingAvailable)
    expect(
      filterQuickSearchCommands(commands, 'double curve').map(({ id }) => id),
    ).toEqual(['drawing.doubleCurve'])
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
