import { useState, type FormEvent, type ReactElement } from 'react'
import type { DrawingLinePattern, DrawingStyle } from '../drawings/types.js'

export interface LineDrawingStyleEditorProps {
  name: string
  initialColor: string
  initialLineWidth: number
  initialLineStyle?: DrawingLinePattern
  onSave: (style: DrawingStyle, useForFutureDrawings: boolean) => void
  onCancel: () => void
}

export function isLineDrawingWidthValid(value: string): boolean {
  const width = Number(value)
  return (
    Number.isFinite(width) &&
    width >= 0.5 &&
    width <= 8 &&
    Number.isInteger(width * 2)
  )
}

export function LineDrawingStyleEditor({
  name,
  initialColor,
  initialLineWidth,
  initialLineStyle = 'solid',
  onSave,
  onCancel,
}: LineDrawingStyleEditorProps): ReactElement {
  const [color, setColor] = useState(initialColor)
  const [lineWidth, setLineWidth] = useState(String(initialLineWidth))
  const [lineStyle, setLineStyle] =
    useState<DrawingLinePattern>(initialLineStyle)
  const [useForFutureDrawings, setUseForFutureDrawings] = useState(false)
  const validWidth = isLineDrawingWidthValid(lineWidth)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validWidth) return
    onSave(
      { color, lineWidth: Number(lineWidth), lineStyle },
      useForFutureDrawings,
    )
  }

  return (
    <form
      className="tc-object-tree__text-editor"
      aria-label={`Line drawing style for ${name}`}
      onSubmit={submit}
    >
      <label className="tc-dialog__field">
        <span>Line color</span>
        <input
          type="color"
          aria-label={`Line color for ${name}`}
          className="tc-dialog__input"
          value={color}
          onChange={(event) => setColor(event.currentTarget.value)}
        />
      </label>
      <label className="tc-dialog__field">
        <span>Line pattern</span>
        <select
          aria-label={`Line pattern for ${name}`}
          className="tc-dialog__input"
          value={lineStyle}
          onChange={(event) =>
            setLineStyle(event.currentTarget.value as DrawingLinePattern)
          }
        >
          <option value="solid">Solid</option>
          <option value="dashed">Dashed</option>
          <option value="dotted">Dotted</option>
        </select>
      </label>
      <label className="tc-dialog__field">
        <span>Line width (CSS px)</span>
        <input
          type="number"
          aria-label={`Line width for ${name}`}
          className="tc-dialog__input"
          min={0.5}
          max={8}
          step={0.5}
          value={lineWidth}
          onChange={(event) => setLineWidth(event.currentTarget.value)}
        />
      </label>
      <label className="tc-dialog__field">
        <input
          type="checkbox"
          aria-label={`Use this style for future ${name.replace(/ \d+$/, '')} drawings`}
          checked={useForFutureDrawings}
          onChange={(event) =>
            setUseForFutureDrawings(event.currentTarget.checked)
          }
        />
        <span>Use this style for future drawings of this type</span>
      </label>
      <div className="tc-object-tree__text-actions">
        <button type="button" onClick={() => onCancel()}>
          Cancel
        </button>
        <button type="submit" disabled={!validWidth}>
          Save style
        </button>
      </div>
    </form>
  )
}
