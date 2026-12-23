import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lightTheme, themeVariables } from '../theme.js'
import type { IndicatorDefinition } from '../indicators/types.js'
import { IndicatorPickerDialog } from './IndicatorPickerDialog.js'

afterEach(cleanup)

describe('IndicatorPickerDialog', () => {
  it('searches the empty list without pretending indicators were added', () => {
    render(
      <IndicatorPickerDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        definitions={[]}
        onClose={() => {}}
        onAdd={() => {}}
      />,
    )
    expect(
      screen.getByRole('dialog', { name: 'Indicators' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'No indicators are available',
    )
    const input = screen.getByRole('searchbox', { name: 'Search indicators' })
    fireEvent.change(input, { target: { value: 'moving average' } })
    expect(screen.getByRole('status')).toHaveTextContent(
      'No indicators are available',
    )
    fireEvent.change(input, { target: { value: 'unknown' } })
    expect(screen.getByRole('status')).toHaveTextContent(
      'No indicators are available',
    )
  })

  it('searches valid definitions and reports a selected definition id', () => {
    const onAdd = vi.fn()
    const definition: IndicatorDefinition = {
      id: 'sma',
      name: 'Moving Average',
      shortName: 'SMA',
      pane: 'overlay',
      inputs: [
        { id: 'period', name: 'Length', default: 9, min: 1, max: 100, step: 1 },
      ],
      plots: [{ id: 'sma', name: 'SMA', type: 'line', color: '#000000' }],
      calculate: () => [],
    }
    render(
      <IndicatorPickerDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        definitions={[definition]}
        onClose={() => {}}
        onAdd={onAdd}
      />,
    )
    const result = screen.getByRole('button', {
      name: 'Moving Average, Overlay',
    })
    expect(result).toBeInTheDocument()
    expect(result).toHaveClass('tc-indicator-picker__result')
    expect(result).toHaveTextContent('Moving Average')
    expect(result).toHaveTextContent('Overlay')
    fireEvent.click(result)
    expect(onAdd).toHaveBeenCalledExactlyOnceWith('sma')
  })

  it('selects a focused result with Enter and Space', () => {
    for (const key of ['Enter', ' ']) {
      const onAdd = vi.fn()
      const definition: IndicatorDefinition = {
        id: 'sma',
        name: 'Moving Average',
        shortName: 'SMA',
        pane: 'overlay',
        inputs: [],
        plots: [{ id: 'sma', name: 'SMA', type: 'line', color: '#000000' }],
        calculate: () => [],
      }
      const { unmount } = render(
        <IndicatorPickerDialog
          open
          triggerRef={createRef()}
          variables={themeVariables(lightTheme)}
          definitions={[definition]}
          onClose={() => {}}
          onAdd={onAdd}
        />,
      )
      const result = screen.getByRole('button', {
        name: 'Moving Average, Overlay',
      })
      result.focus()
      fireEvent.keyDown(result, { key })
      expect(onAdd).toHaveBeenCalledExactlyOnceWith('sma')
      unmount()
    }
  })
})
