import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CompareIcon } from '../icons.js'
import { ToolbarButton } from './ToolbarButton.js'

afterEach(cleanup)

describe('ToolbarButton', () => {
  it('uses its label as tooltip and accessible name', () => {
    render(<ToolbarButton label="Compare" text="Compare" />)
    const button = screen.getByRole('button', { name: 'Compare' })
    expect(button).toHaveAttribute('data-tooltip', 'Compare')
    expect(button).toHaveTextContent('Compare')
    expect(button).toHaveAttribute('type', 'button')
  })

  it('renders an icon before its text and nothing else', () => {
    const { container } = render(
      <ToolbarButton label="Compare" icon={<CompareIcon />}>
        Compare
      </ToolbarButton>,
    )
    const body = container.querySelector('.tc-btn__body')
    if (!body) throw new Error('the button body is missing')
    expect(body.firstElementChild).toHaveClass('tc-btn__icon')
    expect(body.firstElementChild?.querySelector('svg')).not.toBeNull()
    expect(body.textContent).toBe('Compare')
  })

  it('leaves the icon slot out for a text-only button', () => {
    const { container } = render(
      <ToolbarButton label="Save">Save</ToolbarButton>,
    )
    expect(container.querySelector('.tc-btn__icon')).toBeNull()
  })

  it('disables without removing the button from the accessibility tree', () => {
    const onClick = vi.fn()
    render(
      <ToolbarButton label="Indicators" disabled onClick={onClick}>
        Indicators
      </ToolbarButton>,
    )
    const button = screen.getByRole('button', { name: 'Indicators' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAttribute('tabindex', '-1')
    expect(button).not.toHaveAttribute('disabled')
    expect(button).toHaveAttribute('data-tooltip', 'Indicators')
    expect(button).toHaveAttribute('aria-description', 'not available yet')
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('explains a custom reason for being disabled', () => {
    render(
      <ToolbarButton
        label="Enter full screen"
        disabled
        unavailableHint="not supported by this browser"
      />,
    )
    expect(
      screen.getByRole('button', { name: 'Enter full screen' }),
    ).toHaveAttribute('aria-description', 'not supported by this browser')
  })

  it('keeps the plain tooltip while enabled', () => {
    render(<ToolbarButton label="Indicators">Indicators</ToolbarButton>)
    const button = screen.getByRole('button', { name: 'Indicators' })
    expect(button).not.toHaveAttribute('aria-disabled')
    expect(button).not.toHaveAttribute('tabindex')
    expect(button).toHaveAttribute('data-tooltip', 'Indicators')
  })

  it('marks the active choice of a group', () => {
    const { rerender } = render(
      <ToolbarButton label="Auto scale" active>
        auto
      </ToolbarButton>,
    )
    expect(screen.getByRole('button', { name: 'Auto scale' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    rerender(<ToolbarButton label="Auto scale">auto</ToolbarButton>)
    expect(
      screen.getByRole('button', { name: 'Auto scale' }),
    ).not.toHaveAttribute('aria-pressed')
  })

  it('passes menu and class attributes through and forwards its ref', () => {
    const ref = createRef<HTMLButtonElement>()
    const { container } = render(
      <ToolbarButton
        ref={ref}
        label="1 hour"
        className="tc-btn--wide"
        aria-haspopup="menu"
        aria-expanded
      >
        1h
      </ToolbarButton>,
    )
    const button = container.querySelector('button')
    expect(button).toBe(ref.current)
    expect(ref.current).toHaveClass('tc-btn', 'tc-tip', 'tc-btn--wide')
    expect(ref.current).toHaveAttribute('aria-haspopup', 'menu')
    expect(ref.current).toHaveAttribute('aria-expanded', 'true')
  })

  it('calls its click handler while enabled', () => {
    const onClick = vi.fn()
    render(<ToolbarButton label="Undo" onClick={onClick} />)
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onClick).toHaveBeenCalledOnce()
  })
})
