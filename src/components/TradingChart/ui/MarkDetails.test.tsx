import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChartMark } from '../datafeed.js'
import { lightTheme, themeVariables } from '../theme.js'
import { MarkDetails } from './MarkDetails.js'

afterEach(cleanup)

const mark: ChartMark = {
  id: 'earnings',
  time: Date.UTC(2026, 11, 15, 14, 30),
  label: 'E',
  color: '#f0a000',
  text: ['Quarterly earnings', 'Revenue increased'],
}

function renderTrigger() {
  const view = render(<button type="button">Marker trigger</button>)
  return {
    ...view,
    trigger: screen.getByRole('button', {
      name: 'Marker trigger',
    }) as HTMLButtonElement,
  }
}

function renderDetails(
  trigger: HTMLButtonElement,
  pinned: boolean,
  onClose = vi.fn(),
) {
  const view = render(
    <MarkDetails
      id="event-details"
      kind="chart"
      mark={mark}
      trigger={trigger}
      pinned={pinned}
      displayTimeZone="America/New_York"
      position={{ left: 24, top: 48 }}
      variables={themeVariables(lightTheme)}
      onClose={onClose}
    />,
  )
  return { ...view, onClose }
}

describe('MarkDetails', () => {
  it('shows plain text event details in a non-modal tooltip', () => {
    const { trigger } = renderTrigger()
    renderDetails(trigger, false)
    const tooltip = screen.getByRole('tooltip', { name: 'E event details' })
    expect(tooltip).toHaveTextContent('Quarterly earnings')
    expect(tooltip).toHaveTextContent('Revenue increased')
    expect(tooltip).toHaveTextContent('09:30 GMT-5')
    expect(tooltip).not.toHaveAttribute('aria-modal')
    expect(
      screen.queryByRole('button', { name: 'Close event details' }),
    ).toBeNull()
  })

  it('closes pinned details on Escape and provides a close button', () => {
    const { trigger } = renderTrigger()
    const onClose = vi.fn()
    renderDetails(trigger, true, onClose)
    expect(
      screen.getByRole('dialog', { name: 'E event details' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close event details' }))
    expect(onClose).toHaveBeenCalledOnce()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('closes pinned details on an outside pointer press', () => {
    const { trigger } = renderTrigger()
    const onClose = vi.fn()
    renderDetails(trigger, true, onClose)
    fireEvent.pointerDown(document.body)
    expect(onClose).toHaveBeenCalledOnce()
  })
})
