import { useCallback, useSyncExternalStore, type RefObject } from 'react'

export interface FullscreenController {
  /** Whether the document lets elements go fullscreen at all. */
  supported: boolean
  /** Whether the chart's root element is the fullscreen element. */
  isFullscreen: boolean
  /** Enters or leaves fullscreen. */
  toggle: () => void
}

const subscribeToFullscreen = (onChange: () => void): (() => void) => {
  document.addEventListener('fullscreenchange', onChange)
  return () => document.removeEventListener('fullscreenchange', onChange)
}

const subscribeToNothing = (): (() => void) => () => {}

/**
 * Fullscreen state of an element, read from the document on every relevant
 * render. The values never change on their own, so no listener is needed
 * beyond the browser's event; during server rendering both are `false`, which
 * keeps the markup identical to what the client hydrates.
 */
export function useFullscreen(
  target: RefObject<HTMLElement | null>,
): FullscreenController {
  const supported = useSyncExternalStore(
    subscribeToNothing,
    () => document.fullscreenEnabled === true,
    () => false,
  )
  const isFullscreen = useSyncExternalStore(
    subscribeToFullscreen,
    () => !!target.current && document.fullscreenElement === target.current,
    () => false,
  )

  const toggle = useCallback(() => {
    const element = target.current
    if (!element || document.fullscreenEnabled !== true) return
    const transition =
      document.fullscreenElement === element
        ? document.exitFullscreen()
        : element.requestFullscreen?.()
    // A browser may refuse, e.g. without a user gesture; the state then
    // simply follows the document.
    transition?.catch(() => {})
  }, [target])

  return { supported, isFullscreen, toggle }
}
