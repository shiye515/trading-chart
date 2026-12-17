import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TouchNavigationControls } from './TouchNavigationControls.js'

afterEach(cleanup)

const mount = (
  overrides: Partial<React.ComponentProps<typeof TouchNavigationControls>> = {},
) => {
  const props = {
    open: true,
    onClose: vi.fn(),
    onZoomIn: vi.fn(),
    onZoomOut: vi.fn(),
    onScrollLeft: vi.fn(),
    onScrollRight: vi.fn(),
    ...overrides,
  }
  render(<TouchNavigationControls {...props} />)
  return props
}

describe('TouchNavigationControls', () => {
  it('provides accessible zoom and scroll actions', () => {
    const props = mount()
    expect(
      screen.getByRole('toolbar', { name: 'Touch chart navigation' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(props.onZoomIn).toHaveBeenCalledOnce()
    expect(props.onClose).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(props.onZoomOut).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Scroll left' }))
    expect(props.onScrollLeft).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Scroll right' }))
    expect(props.onScrollRight).toHaveBeenCalledOnce()
  })

  it('dismisses on outside pointerdown and stays closed when disabled', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <>
        <button>Outside</button>
        <TouchNavigationControls
          open
          onClose={onClose}
          onZoomIn={() => {}}
          onZoomOut={() => {}}
          onScrollLeft={() => {}}
          onScrollRight={() => {}}
        />
      </>,
    )
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }))
    expect(onClose).toHaveBeenCalledOnce()
    rerender(
      <>
        <button>Outside</button>
        <TouchNavigationControls
          open={false}
          onClose={onClose}
          onZoomIn={() => {}}
          onZoomOut={() => {}}
          onScrollLeft={() => {}}
          onScrollRight={() => {}}
        />
      </>,
    )
    expect(screen.queryByRole('toolbar')).toBeNull()
  })
})
