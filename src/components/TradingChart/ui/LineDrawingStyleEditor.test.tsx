import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  isLineDrawingWidthValid,
  LineDrawingStyleEditor,
} from './LineDrawingStyleEditor.js'

afterEach(cleanup)

describe('LineDrawingStyleEditor', () => {
  it('initializes color and width and saves their edited values', () => {
    const onSave = vi.fn()
    const onCancel = vi.fn()
    render(
      <LineDrawingStyleEditor
        name="Trend line 1"
        initialColor="#123456"
        initialLineWidth={1.5}
        onSave={onSave}
        onCancel={onCancel}
      />,
    )
    const color = screen.getByLabelText('Line color for Trend line 1')
    const width = screen.getByRole('spinbutton', {
      name: 'Line width for Trend line 1',
    })
    const pattern = screen.getByRole('combobox', {
      name: 'Line pattern for Trend line 1',
    })
    expect(color).toHaveValue('#123456')
    expect(width).toHaveValue(1.5)
    expect(pattern).toHaveValue('solid')
    fireEvent.change(color, { target: { value: '#abcdef' } })
    fireEvent.change(width, { target: { value: '2.5' } })
    fireEvent.change(pattern, { target: { value: 'dotted' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    expect(onSave).toHaveBeenCalledExactlyOnceWith(
      {
        color: '#abcdef',
        lineWidth: 2.5,
        lineStyle: 'dotted',
      },
      false,
    )
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('accepts only half-pixel widths from 0.5 through 8 CSS pixels', () => {
    for (const value of ['0.5', '1', '1.5', '8'])
      expect(isLineDrawingWidthValid(value)).toBe(true)
    for (const value of ['', '0', '0.4', '1.25', '8.5', 'Infinity', 'NaN'])
      expect(isLineDrawingWidthValid(value)).toBe(false)
  })

  it('offers Solid, Dashed and Dotted patterns and saves Dashed', () => {
    const onSave = vi.fn()
    render(
      <LineDrawingStyleEditor
        name="Ray 1"
        initialColor="#123456"
        initialLineWidth={1}
        onSave={onSave}
        onCancel={() => {}}
      />,
    )
    const pattern = screen.getByRole('combobox', {
      name: 'Line pattern for Ray 1',
    })
    expect(
      Array.from((pattern as HTMLSelectElement).options).map(
        (item) => item.value,
      ),
    ).toEqual(['solid', 'dashed', 'dotted'])
    fireEvent.change(pattern, { target: { value: 'dashed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    expect(onSave).toHaveBeenCalledWith(
      {
        color: '#123456',
        lineWidth: 1,
        lineStyle: 'dashed',
      },
      false,
    )
  })

  it('saves the explicit choice to use a style for future same-type drawings', () => {
    const onSave = vi.fn()
    render(
      <LineDrawingStyleEditor
        name="Curve 1"
        initialColor="#123456"
        initialLineWidth={2}
        onSave={onSave}
        onCancel={() => {}}
      />,
    )
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Use this style for future Curve drawings',
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    expect(onSave).toHaveBeenCalledWith(
      { color: '#123456', lineWidth: 2, lineStyle: 'solid' },
      true,
    )
  })

  it('disables Save for invalid widths and leaves the style unchanged on Cancel', () => {
    const onSave = vi.fn()
    const onCancel = vi.fn()
    render(
      <LineDrawingStyleEditor
        name="Curve 1"
        initialColor="#2962ff"
        initialLineWidth={1.5}
        onSave={onSave}
        onCancel={onCancel}
      />,
    )
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Line width for Curve 1' }),
      {
        target: { value: '8.25' },
      },
    )
    expect(screen.getByRole('button', { name: 'Save style' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onSave).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
