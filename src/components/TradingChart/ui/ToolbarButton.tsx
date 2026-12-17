import {
  forwardRef,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'

export interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name of the button; also shown as its tooltip. */
  label: string
  /** Line icon drawn before the text. */
  icon?: ReactNode
  text?: string
  /** Text after the icon; leave it out for an icon-only button. */
  children?: ReactNode
  /**
   * Disables the button. It keeps its tooltip and stays in the accessibility
   * tree, because many controls of the shell only announce what later
   * versions will add.
   */
  disabled?: boolean
  /** Marks the button as the current choice of a group. */
  active?: boolean
  /**
   * Why a disabled button is disabled; shown in its tooltip after the label.
   * Defaults to `not available yet`.
   */
  unavailableHint?: string
}

/** Default reason a disabled button gives. */
export const NOT_AVAILABLE_YET = 'not available yet'

/** A button of the chart toolbars, with a tooltip that follows its label. */
export const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(
  function ToolbarButton(
    {
      label,
      icon,
      text,
      children,
      disabled = false,
      active = false,
      unavailableHint = NOT_AVAILABLE_YET,
      className,
      onClick,
      type,
      ...rest
    },
    ref,
  ): ReactElement {
    const classes = ['tc-btn', 'tc-tip', className].filter(Boolean).join(' ')
    return (
      <button
        {...rest}
        ref={ref}
        type={type ?? 'button'}
        className={classes}
        data-tooltip={label}
        aria-description={disabled ? unavailableHint : undefined}
        aria-label={label}
        aria-disabled={disabled || undefined}
        aria-pressed={rest['aria-pressed'] ?? (active || undefined)}
        tabIndex={disabled ? -1 : undefined}
        onClick={(event) => {
          if (disabled) return
          onClick?.(event)
        }}
      >
        <span className="tc-btn__body">
          {icon != null && <span className="tc-btn__icon">{icon}</span>}
          {text ?? children}
        </span>
      </button>
    )
  },
)
