import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lightTheme, themeVariables } from '../theme.js'
import { createDefaultFibonacciLevels } from '../drawings/fibonacci.js'
import { ObjectTreeDialog } from './ObjectTreeDialog.js'
import type { DrawingObject } from '../drawings/types.js'

afterEach(cleanup)

describe('ObjectTreeDialog', () => {
  it('shows an empty tree without fabricating drawing objects', () => {
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
      />,
    )
    expect(
      screen.getByRole('dialog', { name: 'Object tree' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('tree', { name: 'Chart objects' }),
    ).toHaveTextContent('No drawing objects yet.')
    expect(screen.queryAllByRole('treeitem')).toHaveLength(0)
  })

  it('lists drawing objects and forwards selection, visibility, lock and remove', () => {
    const object: DrawingObject = {
      id: 'rectangle-1',
      type: 'rectangle',
      anchors: [
        { time: 0, price: 1 },
        { time: 60000, price: 2 },
      ],
      style: { color: '#123456', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const onSelect = vi.fn(),
      onToggleHidden = vi.fn(),
      onToggleLocked = vi.fn(),
      onRemove = vi.fn()
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[object]}
        onSelect={onSelect}
        onToggleHidden={onToggleHidden}
        onToggleLocked={onToggleLocked}
        onRemove={onRemove}
      />,
    )
    const item = screen.getByRole('treeitem', { name: /rectangle 1/i })
    fireEvent.click(within(item).getByRole('button', { name: 'Rectangle 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hide Rectangle 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lock Rectangle 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Rectangle 1' }))
    expect(item).toHaveAttribute('aria-selected', 'false')
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('rectangle-1')
    expect(onToggleHidden).toHaveBeenCalledExactlyOnceWith('rectangle-1')
    expect(onToggleLocked).toHaveBeenCalledExactlyOnceWith('rectangle-1')
    expect(onRemove).toHaveBeenCalledExactlyOnceWith('rectangle-1')
  })

  it('edits only the selected Fib object and returns focus on save or cancel', () => {
    const fib: DrawingObject = {
      id: 'fib-1',
      type: 'fibonacciRetracement',
      anchors: [
        { time: 0, price: 10 },
        { time: 60_000, price: 20 },
      ],
      style: { color: '#123456', lineWidth: 1.5 },
      fibLevels: createDefaultFibonacciLevels(),
      locked: false,
      hidden: false,
    }
    const onSelect = vi.fn()
    const onUpdateFibonacciLevels = vi.fn()
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[fib]}
        onSelect={onSelect}
        onUpdateFibonacciLevels={onUpdateFibonacciLevels}
      />,
    )

    const settings = screen.getByRole('button', {
      name: 'Settings for Fibonacci retracement 1',
    })
    fireEvent.click(settings)
    expect(settings).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    const editor = screen.getByRole('region', {
      name: 'Fibonacci retracement settings',
    })
    fireEvent.change(
      within(editor).getByRole('spinbutton', {
        name: 'Coefficient for level 1',
      }),
      { target: { value: '0.5' } },
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Save Fibonacci levels' }),
    )
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('fib-1')
    expect(onUpdateFibonacciLevels).toHaveBeenCalledExactlyOnceWith(
      'fib-1',
      expect.arrayContaining([expect.objectContaining({ coefficient: 0.5 })]),
    )
    expect(settings).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(settings)

    fireEvent.click(settings)
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Label for level 1' }),
      { target: { value: 'unsaved' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onUpdateFibonacciLevels).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(settings)
  })

  it('edits text annotations and restores focus after save or cancel', () => {
    const annotation: DrawingObject = {
      id: 'text-1',
      type: 'text',
      anchors: [{ time: 60_000, price: 101 }],
      style: { color: '#ffab00', lineWidth: 1 },
      text: 'Initial\nnote',
      locked: false,
      hidden: false,
    }
    const onSelect = vi.fn()
    const onUpdateText = vi.fn()
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[annotation]}
        onSelect={onSelect}
        onUpdateText={onUpdateText}
      />,
    )

    const edit = screen.getByRole('button', {
      name: 'Edit text for Text annotation 1',
    })
    fireEvent.click(edit)
    expect(edit).toHaveAttribute('aria-expanded', 'true')
    const input = screen.getByRole('textbox', {
      name: 'Text for Text annotation 1',
    })
    expect(input).toHaveValue('Initial\nnote')
    fireEvent.change(input, { target: { value: 'Updated note' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save text' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('text-1')
    expect(onUpdateText).toHaveBeenCalledExactlyOnceWith(
      'text-1',
      'Updated note',
    )
    expect(edit).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(edit)

    fireEvent.click(edit)
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Text for Text annotation 1' }),
      { target: { value: 'Discard this' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onUpdateText).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(edit)
    fireEvent.click(edit)
    expect(
      screen.getByRole('textbox', { name: 'Text for Text annotation 1' }),
    ).toHaveValue('Initial\nnote')
  })

  it('edits Callout text from the Object Tree', () => {
    const callout: DrawingObject = {
      id: 'callout-1',
      type: 'callout',
      anchors: [
        { time: 30_000, price: 100 },
        { time: 90_000, price: 125 },
      ],
      style: { color: '#ffab00', lineWidth: 1 },
      text: 'Resistance',
      locked: false,
      hidden: false,
    }
    const onUpdateText = vi.fn()
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[callout]}
        onUpdateText={onUpdateText}
      />,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Edit text for Callout 1' }),
    )
    const input = screen.getByRole('textbox', {
      name: 'Text for Callout 1',
    })
    expect(input).toHaveValue('Resistance')
    fireEvent.change(input, { target: { value: 'Breakout zone' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save text' }))
    expect(onUpdateText).toHaveBeenCalledExactlyOnceWith(
      'callout-1',
      'Breakout zone',
    )
  })

  it('lists Price Label without exposing a text editor', () => {
    const priceLabel: DrawingObject = {
      id: 'price-label-1',
      type: 'priceLabel',
      anchors: [{ time: 50_000, price: 123.45 }],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[priceLabel]}
      />,
    )
    expect(
      screen.getByRole('treeitem', { name: 'Price label 1' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Edit text for Price label/ }),
    ).toBeNull()
  })

  it('edits a Price Note and allows clearing only its optional note', () => {
    const priceNote: DrawingObject = {
      id: 'price-note-1',
      type: 'priceNote',
      anchors: [
        { time: 30_000, price: 100 },
        { time: 90_000, price: 125 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      text: '',
      locked: false,
      hidden: false,
    }
    const onUpdateText = vi.fn()
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[priceNote]}
        onUpdateText={onUpdateText}
      />,
    )
    const edit = screen.getByRole('button', {
      name: 'Edit text for Price Note 1',
    })
    fireEvent.click(edit)
    const input = screen.getByRole('textbox', {
      name: 'Text for Price Note 1',
    })
    expect(input).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Save text' })).not.toBeDisabled()
    fireEvent.change(input, { target: { value: 'Support level' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save text' }))
    expect(onUpdateText).toHaveBeenCalledExactlyOnceWith(
      'price-note-1',
      'Support level',
    )
    fireEvent.click(edit)
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Text for Price Note 1' }),
      { target: { value: '' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save text' }))
    expect(onUpdateText).toHaveBeenCalledTimes(2)
    expect(onUpdateText).toHaveBeenLastCalledWith('price-note-1', '')
  })

  it('labels a Polyline object in vertex order', () => {
    const polyline: DrawingObject = {
      id: 'polyline-1',
      type: 'polyline',
      anchors: [
        { time: 30_000, price: 100 },
        { time: 60_000, price: 125 },
        { time: 90_000, price: 110 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[polyline]}
      />,
    )
    expect(
      screen.getByRole('treeitem', { name: 'Polyline 1' }),
    ).toBeInTheDocument()
  })

  it('labels a Curve with its three editable anchors', () => {
    const curve: DrawingObject = {
      id: 'curve-1',
      type: 'curve',
      anchors: [
        { time: 30_000, price: 100 },
        { time: 90_000, price: 100 },
        { time: 60_000, price: 120 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[curve]}
      />,
    )
    expect(
      screen.getByRole('treeitem', { name: 'Curve 1' }),
    ).toBeInTheDocument()
  })

  it('labels a Double Curve with four editable anchors', () => {
    const doubleCurve: DrawingObject = {
      id: 'double-curve-1',
      type: 'doubleCurve',
      anchors: [
        { time: 30_000, price: 100 },
        { time: 90_000, price: 100 },
        { time: 60_000, price: 120 },
        { time: 60_000, price: 80 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[doubleCurve]}
      />,
    )
    expect(
      screen.getByRole('treeitem', { name: 'Double Curve 1' }),
    ).toBeInTheDocument()
  })

  it('edits line color and width from Settings with Undo-ready updates', () => {
    const line: DrawingObject = {
      id: 'trend-line-1',
      type: 'trendLine',
      anchors: [
        { time: 30_000, price: 100 },
        { time: 90_000, price: 120 },
      ],
      style: { color: '#123456', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const onSelect = vi.fn()
    const onUpdateStyle = vi.fn()
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[line]}
        onSelect={onSelect}
        onUpdateStyle={onUpdateStyle}
      />,
    )
    const settings = screen.getByRole('button', {
      name: 'Settings for Trend line 1',
    })
    expect(
      screen.getByRole('treeitem', { name: 'Trend line 1' }),
    ).toBeInTheDocument()
    fireEvent.click(settings)
    expect(settings).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('form', { name: 'Line drawing style for Trend line 1' }),
    ).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Line color for Trend line 1'), {
      target: { value: '#abcdef' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Line width for Trend line 1' }),
      { target: { value: '2.5' } },
    )
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Use this style for future Trend line drawings',
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('trend-line-1')
    expect(onUpdateStyle).toHaveBeenCalledExactlyOnceWith(
      'trend-line-1',
      {
        color: '#abcdef',
        lineWidth: 2.5,
        lineStyle: 'solid',
      },
      true,
    )
    expect(settings).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(settings)

    fireEvent.click(settings)
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Line width for Trend line 1' }),
      { target: { value: '3' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onUpdateStyle).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(settings)
  })

  it('offers Reset default only for a line tool with a session override', () => {
    const trendLine: DrawingObject = {
      id: 'trend-line-1',
      type: 'trendLine',
      anchors: [
        { time: 30_000, price: 100 },
        { time: 90_000, price: 120 },
      ],
      style: { color: '#123456', lineWidth: 2, lineStyle: 'dashed' },
      locked: false,
      hidden: false,
    }
    const brush: DrawingObject = {
      id: 'brush-1',
      type: 'brush',
      anchors: trendLine.anchors,
      style: { color: '#123456', lineWidth: 8 },
      locked: false,
      hidden: false,
    }
    const onResetLineStyleDefault = vi.fn()
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[trendLine, brush]}
        lineStyleDefaults={{ trendLine: trendLine.style }}
        onResetLineStyleDefault={onResetLineStyleDefault}
      />,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Reset default for Trend line' }),
    )
    expect(onResetLineStyleDefault).toHaveBeenCalledExactlyOnceWith('trendLine')
    expect(
      screen.queryByRole('button', { name: 'Reset default for Brush' }),
    ).toBeNull()
  })

  it('does not offer line style settings for Brush', () => {
    const brush: DrawingObject = {
      id: 'brush-1',
      type: 'brush',
      anchors: [
        { time: 30_000, price: 100 },
        { time: 90_000, price: 120 },
      ],
      style: { color: '#123456', lineWidth: 8 },
      locked: false,
      hidden: false,
    }
    render(
      <ObjectTreeDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        objects={[brush]}
        onUpdateStyle={() => {}}
      />,
    )
    expect(
      screen.queryByRole('button', { name: 'Settings for Brush 1' }),
    ).toBeNull()
  })
})
