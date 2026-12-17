import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lightTheme, themeVariables } from '../theme.js'
import { TimeScaleMenu } from './TimeScaleMenu.js'

afterEach(cleanup)

function Harness({
  onClose = vi.fn(),
  onReset = vi.fn(),
  onGoToDate = vi.fn(),
}: {
  onClose?: () => void
  onReset?: () => void
  onGoToDate?: () => void
}) {
  const anchorRef = useRef<HTMLButtonElement | null>(null)
  const [point, setPoint] = useState<{ x: number; y: number } | null>({
    x: 260,
    y: 500,
  })
  return (
    <>
      <button ref={anchorRef}>Chart area</button>
      <TimeScaleMenu
        anchorRef={anchorRef}
        point={point}
        variables={themeVariables(lightTheme)}
        onClose={() => {
          setPoint(null)
          onClose()
        }}
        onReset={onReset}
        onGoToDate={onGoToDate}
      />
    </>
  )
}

describe('TimeScaleMenu', () => {
  it('offers reset and go-to actions in a positioned menu', () => {
    const onClose = vi.fn()
    const onReset = vi.fn()
    const onGoToDate = vi.fn()
    render(
      <Harness onClose={onClose} onReset={onReset} onGoToDate={onGoToDate} />,
    )
    const menu = screen.getByRole('menu', { name: 'Time scale' })
    expect(
      screen.getByRole('menuitem', { name: 'Reset chart view' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Go to date' }))
    expect(onGoToDate).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).toBeNull()
    expect(menu).toHaveAttribute('aria-label', 'Time scale')
  })

  it('dispatches Reset chart view and closes the menu', () => {
    const onClose = vi.fn()
    const onReset = vi.fn()
    render(<Harness onClose={onClose} onReset={onReset} />)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Reset chart view' }))
    expect(onReset).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('closes on Escape and returns focus to the chart anchor', () => {
    render(<Harness />)
    const anchor = screen.getByRole('button', { name: 'Chart area' })
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(anchor).toHaveFocus()
  })
})
