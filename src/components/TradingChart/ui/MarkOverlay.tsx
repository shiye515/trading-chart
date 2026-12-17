import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
  useId,
  type CSSProperties,
  type ReactElement,
} from 'react'
import type { ChartMark, TimescaleMark } from '../datafeed.js'
import type { ThemeVariables } from '../theme.js'
import { formatTimeLabel } from '../timeZones.js'
import { positionMarks, type Scene } from '../renderer.js'
import { MarkDetails } from './MarkDetails.js'

export type MarkKind = 'chart' | 'timescale'

export interface MarkActivation {
  kind: MarkKind
  mark: ChartMark | TimescaleMark
  button: HTMLButtonElement
  position: { left: number; top: number }
}

export interface MarkOverlayHandle {
  update: (scene: Scene | null) => void
}

export interface MarkOverlayProps {
  chartMarks: readonly ChartMark[]
  timescaleMarks: readonly TimescaleMark[]
  displayTimeZone: string
  interactive: boolean
  variables: ThemeVariables
  onActivate?: (event: MarkActivation) => void
  onHover?: (event: MarkActivation | null) => void
}

/** Accessible button overlay for the Canvas-rendered time/price coordinates. */
export const MarkOverlay = forwardRef<MarkOverlayHandle, MarkOverlayProps>(
  function MarkOverlay(
    {
      chartMarks,
      timescaleMarks,
      displayTimeZone,
      interactive,
      variables,
      onActivate,
      onHover,
    },
    ref,
  ): ReactElement {
    const elements = useRef(new Map<string, HTMLButtonElement>())
    const detailsId = useId()
    const [hovered, setHovered] = useState<MarkActivation | null>(null)
    const [pinned, setPinned] = useState<MarkActivation | null>(null)
    const activeDetails = pinned ?? hovered
    const activationFor = (
      kind: MarkKind,
      mark: ChartMark | TimescaleMark,
      button: HTMLButtonElement,
    ): MarkActivation => {
      const rect = button.getBoundingClientRect()
      const lines =
        kind === 'chart'
          ? (mark as ChartMark).text
          : (mark as TimescaleMark).tooltip
      const width = Math.min(280, Math.max(180, window.innerWidth - 16))
      const height = 52 + lines.length * 18
      const left = Math.min(
        Math.max(8, rect.left),
        Math.max(8, window.innerWidth - width - 8),
      )
      const below = rect.bottom + 6
      const top =
        below + height <= window.innerHeight - 8
          ? below
          : Math.max(8, rect.top - height - 6)
      return { kind, mark, button, position: { left, top } }
    }
    const closeDetails = useCallback(() => {
      const activation = pinned ?? hovered
      setPinned(null)
      setHovered(null)
      queueMicrotask(() => {
        if (
          activation?.button.isConnected &&
          !activation.button.disabled &&
          !activation.button.hidden
        )
          activation.button.focus()
      })
    }, [hovered, pinned])
    const update = useCallback(
      (scene: Scene | null) => {
        const positions = scene
          ? positionMarks(scene, chartMarks, timescaleMarks)
          : []
        const byKey = new Map(
          positions.map((position) => [position.key, position]),
        )
        for (const [key, element] of elements.current) {
          const position = byKey.get(key)
          element.hidden = !position
          element.style.visibility = position ? 'visible' : 'hidden'
          if (!position) continue
          element.style.left = `${position.left}px`
          element.style.top = `${position.top}px`
        }
      },
      [chartMarks, timescaleMarks],
    )
    useImperativeHandle(ref, () => ({ update }), [update])

    const button = (kind: MarkKind, mark: ChartMark | TimescaleMark) => {
      const key = `${kind}:${mark.id}`
      const timeText = formatTimeLabel(mark.time, displayTimeZone, 86_400_000)
      const description =
        kind === 'chart'
          ? (mark as ChartMark).text.join(' ')
          : (mark as TimescaleMark).tooltip.join(' ')
      const isPinned = pinned?.kind === kind && pinned.mark.id === mark.id
      const isDescribed =
        isPinned || (hovered?.kind === kind && hovered.mark.id === mark.id)
      const style = {
        '--tc-mark-color': mark.color,
        left: 0,
        top: 0,
      } as CSSProperties & { '--tc-mark-color': string }
      return (
        <button
          key={key}
          ref={(element) => {
            if (element) elements.current.set(key, element)
            else elements.current.delete(key)
          }}
          type="button"
          className={`tc-mark-overlay__button tc-mark-overlay__button--${kind}`}
          data-mark-kind={kind}
          data-mark-id={mark.id}
          data-shape={
            kind === 'timescale' ? (mark as TimescaleMark).shape : undefined
          }
          aria-label={`${mark.label} event at ${timeText}`}
          title={
            description
              ? `${timeText}: ${description}`
              : `${mark.label} at ${timeText}`
          }
          aria-controls={isDescribed ? detailsId : undefined}
          aria-describedby={isDescribed ? detailsId : undefined}
          aria-expanded={isPinned}
          disabled={!interactive}
          tabIndex={interactive ? 0 : -1}
          hidden
          style={style}
          onMouseEnter={(event) => {
            const activation = activationFor(kind, mark, event.currentTarget)
            setHovered(activation)
            onHover?.(activation)
          }}
          onMouseLeave={() => {
            setHovered(null)
            onHover?.(null)
          }}
          onFocus={(event) => {
            const activation = activationFor(kind, mark, event.currentTarget)
            setHovered(activation)
            onHover?.(activation)
          }}
          onBlur={() => {
            setHovered(null)
            onHover?.(null)
          }}
          onClick={(event) => {
            const activation = activationFor(kind, mark, event.currentTarget)
            setPinned(activation)
            setHovered(null)
            onActivate?.(activation)
          }}
        >
          {mark.label}
        </button>
      )
    }

    return (
      <div
        className="tc-mark-overlay"
        role="group"
        aria-label="Event markers"
        style={variables as CSSProperties}
      >
        {chartMarks.map((mark) => button('chart', mark))}
        {timescaleMarks.map((mark) => button('timescale', mark))}
        {activeDetails && (
          <MarkDetails
            id={detailsId}
            kind={activeDetails.kind}
            mark={activeDetails.mark}
            trigger={activeDetails.button}
            pinned={pinned !== null}
            displayTimeZone={displayTimeZone}
            position={activeDetails.position}
            variables={variables}
            onClose={closeDetails}
          />
        )}
      </div>
    )
  },
)
