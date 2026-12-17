import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFullscreen } from './useFullscreen.js'

type FullscreenHost = {
  fullscreenEnabled?: boolean
  fullscreenElement?: Element | null
  exitFullscreen?: () => Promise<void>
  requestFullscreen?: () => Promise<void>
}

/** Installs a Fullscreen API that tracks a single element; returns spies. */
function installFullscreen(enabled = true) {
  let element: Element | null = null
  Object.defineProperty(document, 'fullscreenEnabled', {
    configurable: true,
    get: () => enabled,
  })
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => element,
  })
  const request = vi.fn(() => {
    element = target
    document.dispatchEvent(new Event('fullscreenchange'))
    return Promise.resolve()
  })
  const exit = vi.fn(() => {
    element = null
    document.dispatchEvent(new Event('fullscreenchange'))
    return Promise.resolve()
  })
  const target = document.createElement('div')
  ;(document as unknown as FullscreenHost).exitFullscreen = exit
  Object.defineProperty(target, 'requestFullscreen', {
    configurable: true,
    value: request,
  })
  return { target, request, exit, element: () => element }
}

afterEach(() => {
  cleanup()
  const doc = document as unknown as FullscreenHost
  delete doc.fullscreenEnabled
  delete doc.fullscreenElement
  delete doc.exitFullscreen
})

describe('useFullscreen', () => {
  it('reports fullscreen as unsupported where the API is missing', () => {
    const { result } = renderHook(() => {
      const target = { current: document.createElement('div') }
      return useFullscreen(target)
    })
    expect(result.current.supported).toBe(false)
    expect(result.current.isFullscreen).toBe(false)
  })

  it('reports support and the current state', () => {
    const { target } = installFullscreen()
    const { result } = renderHook(() => useFullscreen({ current: target }))
    expect(result.current.supported).toBe(true)
    expect(result.current.isFullscreen).toBe(false)
  })

  it('enters and leaves fullscreen on request', async () => {
    const { target, request, exit } = installFullscreen()
    const { result } = renderHook(() => useFullscreen({ current: target }))

    act(() => {
      result.current.toggle()
    })
    expect(request).toHaveBeenCalledOnce()
    expect(result.current.isFullscreen).toBe(true)

    await act(async () => {
      result.current.toggle()
    })
    expect(exit).toHaveBeenCalledOnce()
    expect(request).toHaveBeenCalledOnce()
    expect(result.current.isFullscreen).toBe(false)
  })

  it('follows the system when fullscreen is left elsewhere', () => {
    const { target } = installFullscreen()
    const { result } = renderHook(() => useFullscreen({ current: target }))
    act(() => {
      result.current.toggle()
    })
    expect(result.current.isFullscreen).toBe(true)
    // The browser ends fullscreen, e.g. because Escape was pressed.
    act(() => {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        get: () => null,
      })
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    expect(result.current.isFullscreen).toBe(false)
  })

  it('does nothing when the element is missing', async () => {
    installFullscreen()
    const { result } = renderHook(() => useFullscreen({ current: null }))
    expect(result.current.isFullscreen).toBe(false)
    act(() => {
      result.current.toggle()
    })
    expect(document.fullscreenElement).toBeNull()
  })

  it('does not toggle while the browser refuses', async () => {
    const { target } = installFullscreen()
    Object.defineProperty(target, 'requestFullscreen', {
      configurable: true,
      value: vi.fn(() => Promise.reject(new TypeError('not allowed'))),
    })
    const { result } = renderHook(() => useFullscreen({ current: target }))
    await act(async () => {
      result.current.toggle()
    })
    expect(result.current.isFullscreen).toBe(false)
  })
})
