import {
  useEffect,
  useRef,
  type ReactElement,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import type { ThemeVariables } from '../theme.js'

export interface DialogProps {
  open: boolean
  title: string
  triggerRef: RefObject<HTMLElement | null>
  onClose: () => void
  children: ReactNode
  className?: string
  variables?: ThemeVariables
}

const FOCUSABLE =
  'a[href], button:not([disabled]):not([aria-disabled="true"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Accessible modal shared by the chart's dialogs. */
export function Dialog({
  open,
  title,
  triggerRef,
  onClose,
  children,
  className,
  variables,
}: DialogProps): ReactElement | null {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const root = dialogRef.current
    if (!root) return
    const returnFocus = triggerRef.current
    const previous = document.activeElement as HTMLElement | null
    const focusables = () => [...root.querySelectorAll<HTMLElement>(FOCUSABLE)]
    const active = document.activeElement as HTMLElement | null
    const items = focusables()
    const requestedFocus = items.find((item) =>
      item.hasAttribute('data-dialog-autofocus'),
    )
    if (requestedFocus) requestedFocus.focus()
    else if (!active || !root.contains(active)) (items[0] ?? root).focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusables()
      if (!items.length) {
        event.preventDefault()
        root.focus()
      } else if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault()
        items[items.length - 1].focus()
      } else if (
        !event.shiftKey &&
        document.activeElement === items[items.length - 1]
      ) {
        event.preventDefault()
        items[0].focus()
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      queueMicrotask(() => {
        // StrictMode replays effects while the dialog remains mounted. A
        // dialog transition may also have mounted its replacement by now.
        if (
          root.isConnected ||
          document.querySelector('[role="dialog"][aria-modal="true"]')
        )
          return
        const target = returnFocus ?? previous
        if (target?.isConnected) target.focus()
      })
    }
  }, [open, triggerRef])

  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div className="tc-dialog-backdrop">
      <div
        ref={dialogRef}
        className={['tc-dialog', className].filter(Boolean).join(' ')}
        style={variables as CSSProperties}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <header className="tc-dialog__header">
          <h2 className="tc-dialog__title">{title}</h2>
          <button
            type="button"
            className="tc-dialog__close"
            aria-label="Close dialog"
            onClick={() => closeRef.current()}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        {children}
      </div>
    </div>,
    document.fullscreenElement ?? document.body,
  )
}
