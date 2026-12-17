import { createPortal } from 'react-dom'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import { clamp } from '../model.js'
import type { ThemeVariables } from '../theme.js'

export interface MenuProps {
  /** Whether the menu is shown. */
  open: boolean
  /** Element the menu hangs off. */
  anchorRef: RefObject<HTMLElement | null>
  /** Viewport coordinates for a context menu. The anchor still receives focus. */
  point?: { x: number; y: number } | null
  /** Called when the menu should close; anything but selecting an item. */
  onClose: () => void
  /** Accessible name of the menu. */
  label: string
  /** Theme variables: the menu is portalled outside the chart root. */
  variables: ThemeVariables
  children: ReactNode
}

interface MenuContextValue {
  /** Closes the menu and returns focus to its anchor. */
  close: () => void
}

const MenuContext = createContext<MenuContextValue | null>(null)

// `useLayoutEffect` would warn during server rendering on React 18, and the
// menu never has to place anything there.
const useClientLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

const GAP = 2
const SCREEN_MARGIN = 8

/**
 * Puts a menu below its anchor, left-aligned. A menu that would run off the
 * bottom edge opens upwards instead; one that would run off the right edge
 * slides left.
 */
function placeMenu(
  anchor: DOMRect,
  menu: HTMLElement,
  point: MenuProps['point'],
): { top: number; left: number } {
  if (point) {
    const fit = (position: number, size: number, viewport: number) => {
      const limit = Math.max(SCREEN_MARGIN, viewport - SCREEN_MARGIN - size)
      const start =
        position + GAP <= limit ? position + GAP : position - size - GAP
      return clamp(start, SCREEN_MARGIN, limit)
    }
    return {
      top: fit(point.y, menu.offsetHeight, window.innerHeight),
      left: fit(point.x, menu.offsetWidth, window.innerWidth),
    }
  }
  const { top, bottom, left } = anchor
  const below = bottom + GAP
  const above = top - GAP - menu.offsetHeight
  const fitsBelow =
    below + menu.offsetHeight <= window.innerHeight - SCREEN_MARGIN
  return {
    top: fitsBelow || above < SCREEN_MARGIN ? below : above,
    left: clamp(
      left,
      SCREEN_MARGIN,
      Math.max(
        SCREEN_MARGIN,
        window.innerWidth - SCREEN_MARGIN - menu.offsetWidth,
      ),
    ),
  }
}

const enabledItems = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>('[role^="menuitem"]')).filter(
    (item) => item.getAttribute('aria-disabled') !== 'true',
  )

/**
 * A list of choices rendered in a portal under `document.body`, so that it is
 * never clipped by the chart container. Keyboard focus moves between the
 * items with the arrow keys; anything else that takes focus closes the menu.
 */
export function Menu({
  open,
  anchorRef,
  point,
  onClose,
  label,
  variables,
  children,
}: MenuProps): ReactElement | null {
  const menuRef = useRef<HTMLUListElement | null>(null)
  // Handlers and effects read the latest callback through this ref.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // The portalled element is measured and placed before the browser paints.
  useClientLayoutEffect(() => {
    const menu = menuRef.current
    const anchor = anchorRef.current
    if (!menu || !anchor) return
    const { top, left } = placeMenu(anchor.getBoundingClientRect(), menu, point)
    menu.style.top = `${top}px`
    menu.style.left = `${left}px`
    menu.style.visibility = 'visible'
    const items = enabledItems(menu)
    const current =
      items.find((item) =>
        item.matches('[role="menuitemradio"][aria-checked="true"]'),
      ) ?? items[0]
    current?.focus()
  }, [open, anchorRef, point?.x, point?.y])

  useEffect(() => {
    if (!open) return
    const isInside = (target: EventTarget | null): boolean => {
      const node = target as Node | null
      if (!node) return false
      return (
        (menuRef.current?.contains(node) ?? false) ||
        (anchorRef.current?.contains(node) ?? false)
      )
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!isInside(event.target)) onCloseRef.current()
    }
    const onFocusIn = (event: FocusEvent) => {
      if (!isInside(event.target)) onCloseRef.current()
    }
    const onResize = () => onCloseRef.current()
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('focusin', onFocusIn)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('focusin', onFocusIn)
      window.removeEventListener('resize', onResize)
    }
  }, [open, anchorRef])

  const close = useCallback(() => {
    onCloseRef.current()
    anchorRef.current?.focus()
  }, [anchorRef])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLUListElement>) => {
    const items = menuRef.current ? enabledItems(menuRef.current) : []
    if (items.length === 0) return
    const current = items.findIndex((item) => item === document.activeElement)
    let next: number
    switch (event.key) {
      case 'ArrowDown':
        next = (current + 1) % items.length
        break
      case 'ArrowUp':
        next = (current - 1 + items.length) % items.length
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = items.length - 1
        break
      case 'Enter':
      case ' ':
        // The focused item reacts to a click, as it would to a pointer.
        event.preventDefault()
        ;(document.activeElement as HTMLElement | null)?.click()
        return
      case 'Escape':
        event.preventDefault()
        close()
        return
      case 'Tab':
        // Focus moves on to the next control outside the menu.
        onCloseRef.current()
        return
      default:
        return
    }
    event.preventDefault()
    items[next]?.focus()
  }

  if (typeof document === 'undefined' || !open) return null

  return createPortal(
    <MenuContext.Provider value={{ close }}>
      <ul
        ref={menuRef}
        role="menu"
        aria-label={label}
        className={point ? 'tc-menu tc-menu--context' : 'tc-menu'}
        style={{ ...variables, visibility: 'hidden' }}
        onKeyDown={onKeyDown}
      >
        {children}
      </ul>
    </MenuContext.Provider>,
    // The browser hides everything outside a fullscreen element.
    document.fullscreenElement ?? document.body,
  )
}

export interface MenuGroupProps {
  /** Heading shown above the group. */
  label: string
  children: ReactNode
}

/** A named group of menu items with a small heading. */
export function MenuGroup({ label, children }: MenuGroupProps): ReactElement {
  return (
    <li role="none">
      <ul role="group" aria-label={label} className="tc-menu__group">
        <li role="none">
          <div className="tc-menu__heading" aria-hidden="true">
            {label}
          </div>
        </li>
        {children}
      </ul>
    </li>
  )
}

export interface MenuItemProps {
  /** A checked state denotes a radio item unless this is a checkbox. */
  checked?: boolean
  checkbox?: boolean
  onSelect: () => void
  disabled?: boolean
  /** Accessible and pointer hint explaining why a disabled item is unavailable. */
  unavailableHint?: string
  children: ReactNode
}

/** One choice of a menu. Selecting it closes the menu. */
export function MenuItem({
  checked,
  checkbox = false,
  onSelect,
  disabled = false,
  unavailableHint,
  children,
}: MenuItemProps): ReactElement {
  const menu = useContext(MenuContext)
  return (
    <li role="none">
      <div
        role={
          checked === undefined
            ? 'menuitem'
            : checkbox
              ? 'menuitemcheckbox'
              : 'menuitemradio'
        }
        tabIndex={-1}
        aria-checked={checked}
        aria-disabled={disabled || undefined}
        aria-description={disabled ? unavailableHint : undefined}
        title={disabled ? unavailableHint : undefined}
        className="tc-menu__item"
        onClick={() => {
          if (disabled) return
          onSelect()
          menu?.close()
        }}
      >
        {children}
      </div>
    </li>
  )
}
