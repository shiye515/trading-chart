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
})
