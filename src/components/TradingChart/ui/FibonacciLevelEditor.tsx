import { useState, type ReactElement } from 'react'
import {
  createDefaultFibonacciLevels,
  MAX_FIBONACCI_LEVELS,
} from '../drawings/fibonacci.js'
import type { FibonacciLevelConfig } from '../drawings/types.js'

export interface FibonacciLevelEditorProps {
  levels: readonly FibonacciLevelConfig[]
  fallbackColor: string
  onSave: (levels: readonly FibonacciLevelConfig[]) => void
  onCancel: () => void
}

const isHexColor = (value: string): boolean => /^#[0-9a-f]{6}$/i.test(value)

const copyLevels = (
  levels: readonly FibonacciLevelConfig[],
): FibonacciLevelConfig[] => levels.map((level) => ({ ...level }))

/** Inline, per-object editor for a Fibonacci retracement's visible levels. */
export function FibonacciLevelEditor({
  ...props
}: FibonacciLevelEditorProps): ReactElement {
  return (
    <FibonacciLevelEditorDraft key={JSON.stringify(props.levels)} {...props} />
  )
}

function FibonacciLevelEditorDraft({
  levels,
  fallbackColor,
  onSave,
  onCancel,
}: FibonacciLevelEditorProps): ReactElement {
  const [draft, setDraft] = useState(() => copyLevels(levels))
  const isValid =
    draft.length <= MAX_FIBONACCI_LEVELS &&
    draft.every(
      (level) =>
        Number.isFinite(level.coefficient) &&
        typeof level.label === 'string' &&
        (level.color === null || isHexColor(level.color)),
    )

  const updateLevel = (index: number, patch: Partial<FibonacciLevelConfig>) =>
    setDraft((previous) =>
      previous.map((level, levelIndex) =>
        levelIndex === index ? { ...level, ...patch } : level,
      ),
    )

  const addLevel = () =>
    setDraft((previous) =>
      previous.length >= MAX_FIBONACCI_LEVELS
        ? previous
        : [
            ...previous,
            {
              coefficient: 1.618,
              visible: true,
              label: '',
              color: null,
            },
          ],
    )

  return (
    <section
      className="tc-fibonacci-level-editor"
      role="region"
      aria-label="Fibonacci retracement settings"
    >
      <h3 className="tc-fibonacci-level-editor__title">
        Fibonacci retracement settings
      </h3>
      <div className="tc-fibonacci-level-editor__levels">
        {draft.map((level, index) => {
          const name = `level ${index + 1}`
          const inheritedColor = level.color === null
          const colorValue = isHexColor(level.color ?? '')
            ? level.color!
            : fallbackColor
          return (
            <fieldset
              className="tc-fibonacci-level-editor__row"
              key={index}
              aria-label={`Fibonacci ${name}`}
            >
              <legend>Level {index + 1}</legend>
              <label>
                <span>Coefficient</span>
                <input
                  aria-label={`Coefficient for ${name}`}
                  type="number"
                  step="any"
                  value={
                    Number.isFinite(level.coefficient) ? level.coefficient : ''
                  }
                  onChange={(event) => {
                    const value = event.currentTarget.value
                    updateLevel(index, {
                      coefficient: value === '' ? Number.NaN : Number(value),
                    })
                  }}
                />
              </label>
              <label>
                <span>Label</span>
                <input
                  aria-label={`Label for ${name}`}
                  type="text"
                  value={level.label}
                  onChange={(event) =>
                    updateLevel(index, { label: event.currentTarget.value })
                  }
                />
              </label>
              <label className="tc-fibonacci-level-editor__toggle">
                <input
                  aria-label={`Show ${name}`}
                  type="checkbox"
                  checked={level.visible}
                  onChange={(event) =>
                    updateLevel(index, { visible: event.currentTarget.checked })
                  }
                />
                <span>Show</span>
              </label>
              <label className="tc-fibonacci-level-editor__toggle">
                <input
                  aria-label={`Inherit drawing color for ${name}`}
                  type="checkbox"
                  checked={inheritedColor}
                  onChange={(event) =>
                    updateLevel(index, {
                      color: event.currentTarget.checked ? null : colorValue,
                    })
                  }
                />
                <span>Inherit color</span>
              </label>
              <label>
                <span>Color</span>
                <input
                  aria-label={`Color for ${name}`}
                  type="color"
                  value={colorValue}
                  disabled={inheritedColor}
                  onChange={(event) =>
                    updateLevel(index, { color: event.currentTarget.value })
                  }
                />
              </label>
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() =>
                  setDraft((previous) =>
                    previous.filter((_, levelIndex) => levelIndex !== index),
                  )
                }
              >
                Remove
              </button>
            </fieldset>
          )
        })}
      </div>
      {!isValid && (
        <p className="tc-fibonacci-level-editor__error" role="alert">
          Use finite coefficients and valid hexadecimal colors.
        </p>
      )}
      <div className="tc-fibonacci-level-editor__actions">
        <button
          type="button"
          aria-label="Add Fibonacci level"
          disabled={draft.length >= MAX_FIBONACCI_LEVELS}
          onClick={addLevel}
        >
          Add level
        </button>
        <button
          type="button"
          aria-label="Restore default Fibonacci levels"
          onClick={() => setDraft(createDefaultFibonacciLevels())}
        >
          Restore defaults
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          aria-label="Save Fibonacci levels"
          disabled={!isValid}
          onClick={() => onSave(copyLevels(draft))}
        >
          Save
        </button>
      </div>
    </section>
  )
}
