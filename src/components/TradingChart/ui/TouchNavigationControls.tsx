import { useEffect, useRef, type ReactElement } from 'react'

export interface TouchNavigationControlsProps {
  open: boolean
  onClose: () => void
  onZoomIn: () => void
  onZoomOut: () => void
  onScrollLeft: () => void
  onScrollRight: () => void
}

export function TouchNavigationControls({
  open,
  onClose,
  onZoomIn,
  onZoomOut,
  onScrollLeft,
  onScrollRight,
}: TouchNavigationControlsProps): ReactElement | null {
  const rootRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && !rootRef.current?.contains(target)) onClose()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () =>
      document.removeEventListener('pointerdown', onPointerDown, true)
  }, [onClose, open])

  if (!open) return null

  const select = (action: () => void) => () => {
    action()
    onClose()
  }

  return (
    <div
      ref={rootRef}
      className="tc-touch-navigation"
      role="toolbar"
      aria-label="Touch chart navigation"
      aria-orientation="horizontal"
    >
      <button type="button" aria-label="Zoom in" onClick={select(onZoomIn)}>
        +
      </button>
      <button type="button" aria-label="Zoom out" onClick={select(onZoomOut)}>
        −
      </button>
      <button
        type="button"
        aria-label="Scroll left"
        onClick={select(onScrollLeft)}
      >
        ←
      </button>
      <button
        type="button"
        aria-label="Scroll right"
        onClick={select(onScrollRight)}
      >
        →
      </button>
    </div>
  )
}
