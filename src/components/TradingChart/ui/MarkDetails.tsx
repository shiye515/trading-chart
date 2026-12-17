import { useEffect, useRef, type CSSProperties, type ReactElement } from 'react'
import type { ChartMark, TimescaleMark } from '../datafeed.js'
import type { ThemeVariables } from '../theme.js'
import { formatTimeLabel } from '../timeZones.js'
import type { MarkKind } from './MarkOverlay.js'

export interface MarkDetailsProps {
  id: string
  kind: MarkKind
  mark: ChartMark | TimescaleMark
  trigger: HTMLButtonElement
  pinned: boolean
  displayTimeZone: string
  position: { left: number; top: number }
  variables: ThemeVariables
  onClose: () => void
}

/** Plain-text details for one bar or time-scale event marker. */
export function MarkDetails({
  id,
  kind,
  mark,
  trigger,
  pinned,
  displayTimeZone,
  position,
  variables,
  onClose,
}: MarkDetailsProps): ReactElement {
  const detailsRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!pinned) return
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCloseRef.current()
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (
        target instanceof Node &&
        (detailsRef.current?.contains(target) || trigger.contains(target))
      )
        return
      onCloseRef.current()
    }
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [pinned, trigger])

  const lines =
    kind === 'chart'
      ? (mark as ChartMark).text
      : (mark as TimescaleMark).tooltip
  const timeText = formatTimeLabel(mark.time, displayTimeZone, 86_400_000, true)
  const style = {
    '--tc-mark-color': mark.color,
    left: `${position.left}px`,
    top: `${position.top}px`,
  } as CSSProperties & { '--tc-mark-color': string }
  return (
    <div
      id={id}
      ref={detailsRef}
      className="tc-mark-details"
      role={pinned ? 'dialog' : 'tooltip'}
      aria-label={`${mark.label} event details`}
      style={{ ...variables, ...style }}
      tabIndex={-1}
    >
      <div className="tc-mark-details__heading">
        <strong>{mark.label}</strong>
        <time>{timeText}</time>
        {pinned && (
          <button
            ref={closeRef}
            type="button"
            aria-label="Close event details"
            onClick={onClose}
          >
            ×
          </button>
        )}
      </div>
      {lines.length > 0 && (
        <ul className="tc-mark-details__lines">
          {lines.map((line, index) => (
            <li key={`${index}:${line}`}>{line}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
