import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createDefaultFibonacciLevels,
  MAX_FIBONACCI_LEVELS,
} from '../drawings/fibonacci.js'
import { FibonacciLevelEditor } from './FibonacciLevelEditor.js'

afterEach(cleanup)

describe('FibonacciLevelEditor', () => {
  it('saves one level coefficient, visibility, label and color', () => {
    const onSave = vi.fn()
    const onCancel = vi.fn()
    render(
      <FibonacciLevelEditor
        levels={createDefaultFibonacciLevels()}
        fallbackColor="#123456"
        onSave={onSave}
        onCancel={onCancel}
      />,
    )
    const editor = screen.getByRole('region', {
      name: 'Fibonacci retracement settings',
    })
    const first = within(editor).getByRole('group', {
      name: 'Fibonacci level 1',
    })
    fireEvent.change(
      within(first).getByRole('spinbutton', {
        name: 'Coefficient for level 1',
      }),
      { target: { value: '0.5' } },
    )
    fireEvent.change(
      within(first).getByRole('textbox', { name: 'Label for level 1' }),
      { target: { value: 'Midpoint' } },
    )
    fireEvent.click(
      within(first).getByRole('checkbox', { name: 'Show level 1' }),
    )
    fireEvent.click(
      within(first).getByRole('checkbox', {
        name: 'Inherit drawing color for level 1',
      }),
    )
    fireEvent.change(within(first).getByLabelText('Color for level 1'), {
      target: { value: '#aabbcc' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Save Fibonacci levels' }),
    )

    expect(onSave).toHaveBeenCalledOnce()
    expect(onSave.mock.calls[0]![0][0]).toEqual({
      coefficient: 0.5,
      visible: false,
      label: 'Midpoint',
      color: '#aabbcc',
    })
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('adds/removes levels, restores defaults and caps the list at 24', () => {
    const onSave = vi.fn()
    const onCancel = vi.fn()
    const levels = Array.from({ length: MAX_FIBONACCI_LEVELS }, (_, index) => ({
      coefficient: index / 10,
      visible: true,
      label: '',
      color: null,
    }))
    const { rerender } = render(
      <FibonacciLevelEditor
        levels={levels}
        fallbackColor="#123456"
        onSave={onSave}
        onCancel={onCancel}
      />,
    )
    expect(
      screen.getByRole('button', { name: 'Add Fibonacci level' }),
    ).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Remove level 1' }))
    expect(
      screen.getAllByRole('group', { name: /Fibonacci level/ }),
    ).toHaveLength(23)
    fireEvent.click(
      screen.getByRole('button', { name: 'Restore default Fibonacci levels' }),
    )
    expect(
      screen.getAllByRole('group', { name: /Fibonacci level/ }),
    ).toHaveLength(7)

    rerender(
      <FibonacciLevelEditor
        levels={createDefaultFibonacciLevels()}
        fallbackColor="#123456"
        onSave={onSave}
        onCancel={onCancel}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Add Fibonacci level' }))
    expect(
      screen.getAllByRole('group', { name: /Fibonacci level/ }),
    ).toHaveLength(8)
  })

  it('blocks non-finite coefficients and cancels without saving', () => {
    const onSave = vi.fn()
    const onCancel = vi.fn()
    render(
      <FibonacciLevelEditor
        levels={createDefaultFibonacciLevels()}
        fallbackColor="#123456"
        onSave={onSave}
        onCancel={onCancel}
      />,
    )
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Coefficient for level 1' }),
      {
        target: { value: '' },
      },
    )
    expect(screen.getByRole('alert')).toHaveTextContent('finite coefficients')
    expect(
      screen.getByRole('button', { name: 'Save Fibonacci levels' }),
    ).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onSave).not.toHaveBeenCalled()
  })
})
