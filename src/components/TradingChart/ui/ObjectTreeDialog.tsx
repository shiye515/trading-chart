import { useRef, useState, type RefObject } from 'react'
import type { ThemeVariables } from '../theme.js'
import { createDefaultFibonacciLevels } from '../drawings/fibonacci.js'
import type {
  DrawingObject,
  DrawingStyle,
  FibonacciLevelConfig,
  LineStyleDrawingType,
} from '../drawings/types.js'
import { isLineStyleDrawingType } from '../drawings/types.js'
import { HideIcon, LockIcon, RemoveIcon } from '../icons.js'
import { Dialog } from './Dialog.js'
import { FibonacciLevelEditor } from './FibonacciLevelEditor.js'
import { LineDrawingStyleEditor } from './LineDrawingStyleEditor.js'

export interface ObjectTreeDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  variables: ThemeVariables
  onClose: () => void
  objects?: readonly DrawingObject[]
  selectedId?: string | null
  hideAll?: boolean
  lockAll?: boolean
  onSelect?: (id: string) => void
  onToggleHidden?: (id: string) => void
  onToggleLocked?: (id: string) => void
  onRemove?: (id: string) => void
  onUpdateText?: (id: string, text: string) => void
  onUpdateFibonacciLevels?: (
    id: string,
    levels: readonly FibonacciLevelConfig[],
  ) => void
  lineStyleDefaults?: Partial<Record<LineStyleDrawingType, DrawingStyle>>
  onUpdateStyle?: (
    id: string,
    style: DrawingStyle,
    useForFutureDrawings?: boolean,
  ) => void
  onResetLineStyleDefault?: (type: LineStyleDrawingType) => void
}

export function ObjectTreeDialog({
  open,
  triggerRef,
  variables,
  onClose,
  objects = [],
  selectedId = null,
  hideAll = false,
  lockAll = false,
  onSelect,
  onToggleHidden,
  onToggleLocked,
  onRemove,
  onUpdateText,
  onUpdateFibonacciLevels,
  onUpdateStyle,
  lineStyleDefaults = {},
  onResetLineStyleDefault,
}: ObjectTreeDialogProps) {
  const [editingFibonacciId, setEditingFibonacciId] = useState<string | null>(
    null,
  )
  const [editingTextId, setEditingTextId] = useState<string | null>(null)
  const [editingStyleId, setEditingStyleId] = useState<string | null>(null)
  const [textDraft, setTextDraft] = useState('')
  const settingsButtonRefs = useRef(new Map<string, HTMLButtonElement>())
  const styleEditButtonRefs = useRef(new Map<string, HTMLButtonElement>())
  const textEditButtonRefs = useRef(new Map<string, HTMLButtonElement>())
  const editingFibonacci = objects.find(
    (object) => object.id === editingFibonacciId,
  )

  const closeEditor = (id: string) => {
    setEditingFibonacciId(null)
    settingsButtonRefs.current.get(id)?.focus()
  }
  const closeTextEditor = (id: string) => {
    setEditingTextId(null)
    textEditButtonRefs.current.get(id)?.focus()
  }
  const closeStyleEditor = (id: string) => {
    setEditingStyleId(null)
    styleEditButtonRefs.current.get(id)?.focus()
  }
  const closeDialog = () => {
    setEditingFibonacciId(null)
    setEditingTextId(null)
    setEditingStyleId(null)
    onClose()
  }

  return (
    <Dialog
      open={open}
      title="Object tree"
      triggerRef={triggerRef}
      onClose={closeDialog}
      variables={variables}
      className="tc-object-tree"
    >
      <div className="tc-dialog__body">
        <div role="tree" aria-label="Chart objects">
          {objects.length === 0 ? (
            <p className="tc-dialog__empty">No drawing objects yet.</p>
          ) : (
            <ul className="tc-object-tree__items">
              {objects.map((object, index) => {
                const typeLabel = {
                  trendLine: 'Trend line',
                  arrowLine: 'Arrow line',
                  polyline: 'Polyline',
                  curve: 'Curve',
                  doubleCurve: 'Double Curve',
                  horizontalLine: 'Horizontal line',
                  horizontalRay: 'Horizontal Ray',
                  verticalLine: 'Vertical line',
                  crossLine: 'Cross line',
                  extendedLine: 'Extended line',
                  parallelChannel: 'Parallel channel',
                  gannBox: 'Gann Box',
                  pitchfork: "Andrews' Pitchfork",
                  trianglePattern: 'Triangle pattern',
                  headAndShouldersPattern: 'Head and Shoulders pattern',
                  doubleTopBottomPattern: 'Double Top/Bottom pattern',
                  elliottImpulseWave: 'Elliott Impulse Wave',
                  elliottCorrectionWave: 'Elliott Correction Wave',
                  ray: 'Ray',
                  rectangle: 'Rectangle',
                  ellipse: 'Ellipse',
                  priceRange: 'Price range',
                  datePriceRange: 'Date and Price Range',
                  anchoredVwap: 'Anchored VWAP',
                  fixedRangeVolumeProfile: 'Fixed Range Volume Profile',
                  longPosition: 'Long position',
                  shortPosition: 'Short position',
                  fibonacciFan: 'Fibonacci Fan',
                  fibonacciArcs: 'Fibonacci Arcs',
                  fibonacciCircles: 'Fibonacci Circles',
                  fibonacciSpiral: 'Fibonacci Spiral',
                  fibonacciWedge: 'Fibonacci Wedge',
                  brush: 'Brush',
                  highlighter: 'Highlighter',
                  callout: 'Callout',
                  priceLabel: 'Price label',
                  priceNote: 'Price Note',
                  gannFan: 'Gann Fan',
                  fibonacciChannel: 'Fibonacci Channel',
                  fibonacciTimeZones: 'Fibonacci Time Zones',
                  fibonacciRetracement: 'Fibonacci retracement',
                  fibonacciExtension: 'Trend-Based Fib Extension',
                  text: 'Text annotation',
                  starMarker: 'Star marker',
                  flagMarker: 'Flag marker',
                  circleMarker: 'Circle marker',
                  arrowMarker: 'Arrow marker',
                }[object.type]
                const name = `${typeLabel} ${index + 1}`
                const hasFibSettings =
                  object.type === 'fibonacciRetracement' &&
                  onUpdateFibonacciLevels !== undefined
                const hasTextEditor =
                  (object.type === 'text' ||
                    object.type === 'callout' ||
                    object.type === 'priceNote') &&
                  onUpdateText !== undefined
                const lineStyleType = isLineStyleDrawingType(object.type)
                  ? object.type
                  : null
                const hasLineStyleSettings =
                  lineStyleType !== null && onUpdateStyle !== undefined
                const hasLineStyleDefault =
                  lineStyleType !== null &&
                  lineStyleDefaults[lineStyleType] !== undefined
                const editingText = editingTextId === object.id
                const editingStyle = editingStyleId === object.id
                return (
                  <li
                    key={object.id}
                    role="treeitem"
                    aria-label={`${name}${object.hidden || hideAll ? ', Hidden' : ''}${object.locked || lockAll ? ', Locked' : ''}`}
                    aria-selected={selectedId === object.id}
                    data-has-settings={
                      hasFibSettings ||
                      hasTextEditor ||
                      hasLineStyleSettings ||
                      hasLineStyleDefault
                        ? 'true'
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      className="tc-object-tree__select"
                      onClick={() => {
                        setEditingFibonacciId(null)
                        setEditingTextId(null)
                        setEditingStyleId(null)
                        onSelect?.(object.id)
                      }}
                    >
                      {name}
                      <span>{object.hidden || hideAll ? 'Hidden' : ''}</span>
                      <span>{object.locked || lockAll ? 'Locked' : ''}</span>
                    </button>
                    {hasTextEditor && (
                      <button
                        ref={(button) => {
                          if (button)
                            textEditButtonRefs.current.set(object.id, button)
                          else textEditButtonRefs.current.delete(object.id)
                        }}
                        type="button"
                        aria-label={`Edit text for ${name}`}
                        aria-expanded={editingText}
                        onClick={(event) => {
                          onSelect?.(object.id)
                          setEditingFibonacciId(null)
                          setEditingStyleId(null)
                          textEditButtonRefs.current.set(
                            object.id,
                            event.currentTarget,
                          )
                          setTextDraft(object.text ?? '')
                          setEditingTextId(object.id)
                        }}
                      >
                        Edit text
                      </button>
                    )}
                    {hasFibSettings && (
                      <button
                        ref={(button) => {
                          if (button)
                            settingsButtonRefs.current.set(object.id, button)
                          else settingsButtonRefs.current.delete(object.id)
                        }}
                        type="button"
                        aria-label={`Settings for ${name}`}
                        aria-expanded={editingFibonacciId === object.id}
                        onClick={(event) => {
                          onSelect?.(object.id)
                          setEditingStyleId(null)
                          settingsButtonRefs.current.set(
                            object.id,
                            event.currentTarget,
                          )
                          setEditingFibonacciId(object.id)
                        }}
                      >
                        Settings
                      </button>
                    )}
                    {hasLineStyleSettings && (
                      <button
                        ref={(button) => {
                          if (button)
                            styleEditButtonRefs.current.set(object.id, button)
                          else styleEditButtonRefs.current.delete(object.id)
                        }}
                        type="button"
                        aria-label={`Settings for ${name}`}
                        aria-expanded={editingStyle}
                        onClick={(event) => {
                          onSelect?.(object.id)
                          setEditingFibonacciId(null)
                          setEditingTextId(null)
                          styleEditButtonRefs.current.set(
                            object.id,
                            event.currentTarget,
                          )
                          setEditingStyleId(object.id)
                        }}
                      >
                        Settings
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`${object.hidden || hideAll ? 'Show' : 'Hide'} ${name}`}
                      disabled={hideAll}
                      onClick={() => onToggleHidden?.(object.id)}
                    >
                      <HideIcon />
                    </button>
                    <button
                      type="button"
                      aria-label={`${object.locked || lockAll ? 'Unlock' : 'Lock'} ${name}`}
                      disabled={lockAll}
                      onClick={() => onToggleLocked?.(object.id)}
                    >
                      <LockIcon />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${name}`}
                      onClick={() => onRemove?.(object.id)}
                    >
                      <RemoveIcon />
                    </button>
                    {editingText && (
                      <form
                        className="tc-object-tree__text-editor"
                        aria-label={`Edit ${name}`}
                        onSubmit={(event) => {
                          event.preventDefault()
                          const value = textDraft.trim()
                          if (!value && object.type !== 'priceNote') return
                          onUpdateText?.(object.id, value)
                          closeTextEditor(object.id)
                        }}
                      >
                        <label className="tc-dialog__field">
                          <span>
                            {object.type === 'priceNote' ? 'Note' : 'Text'}
                          </span>
                          <textarea
                            autoFocus
                            aria-label={`Text for ${name}`}
                            className="tc-dialog__input tc-object-tree__text-input"
                            value={textDraft}
                            onChange={(event) =>
                              setTextDraft(event.currentTarget.value)
                            }
                          />
                        </label>
                        <div className="tc-object-tree__text-actions">
                          <button
                            type="button"
                            onClick={() => closeTextEditor(object.id)}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={
                              !textDraft.trim() && object.type !== 'priceNote'
                            }
                          >
                            Save text
                          </button>
                        </div>
                      </form>
                    )}
                    {editingStyle && onUpdateStyle && (
                      <LineDrawingStyleEditor
                        key={object.id}
                        name={name}
                        initialColor={object.style.color}
                        initialLineWidth={object.style.lineWidth}
                        initialLineStyle={object.style.lineStyle ?? 'solid'}
                        onCancel={() => closeStyleEditor(object.id)}
                        onSave={(style, useForFutureDrawings) => {
                          onUpdateStyle(object.id, style, useForFutureDrawings)
                          closeStyleEditor(object.id)
                        }}
                      />
                    )}
                    {hasLineStyleDefault &&
                      onResetLineStyleDefault &&
                      lineStyleType && (
                        <button
                          type="button"
                          aria-label={`Reset default for ${typeLabel}`}
                          onClick={() => onResetLineStyleDefault(lineStyleType)}
                        >
                          Reset default
                        </button>
                      )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        {editingFibonacci?.type === 'fibonacciRetracement' &&
          onUpdateFibonacciLevels && (
            <FibonacciLevelEditor
              key={editingFibonacci.id}
              levels={
                editingFibonacci.fibLevels ?? createDefaultFibonacciLevels()
              }
              fallbackColor={editingFibonacci.style.color}
              onSave={(levels) => {
                onUpdateFibonacciLevels(editingFibonacci.id, levels)
                closeEditor(editingFibonacci.id)
              }}
              onCancel={() => closeEditor(editingFibonacci.id)}
            />
          )}
      </div>
    </Dialog>
  )
}
