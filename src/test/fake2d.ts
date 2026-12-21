/**
 * Test double for the Canvas 2D context.
 *
 * jsdom has no canvas implementation, so the unit tests render into a fake
 * context that records every draw call together with a snapshot of the style
 * state (fill/stroke colours, line width, font and dash pattern) at the moment
 * of the call.
 */

export interface FakeDrawCall {
  op: string
  args: unknown[]
  style: {
    fillStyle?: unknown
    strokeStyle?: unknown
    lineWidth?: unknown
    font?: unknown
    lineDash?: unknown
    globalAlpha?: unknown
  }
}

export type Fake2DContext = CanvasRenderingContext2D & { calls: FakeDrawCall[] }

export function createFake2DContext(): Fake2DContext {
  const calls: FakeDrawCall[] = []
  let state: Record<string, unknown> = {}
  const stack: (typeof state)[] = []
  const snapshot = () => ({
    fillStyle: state.fillStyle,
    strokeStyle: state.strokeStyle,
    lineWidth: state.lineWidth,
    font: state.font,
    lineDash: state.lineDash,
    globalAlpha: state.globalAlpha,
  })
  const record =
    (op: string) =>
    (...args: unknown[]) => {
      calls.push({ op, args, style: snapshot() })
    }
  const api: Record<string, unknown> = {
    save() {
      stack.push({ ...state })
      record('save')()
    },
    restore() {
      state = stack.pop() ?? state
      record('restore')()
    },
    beginPath: record('beginPath'),
    closePath: record('closePath'),
    moveTo: record('moveTo'),
    lineTo: record('lineTo'),
    stroke: record('stroke'),
    fill: record('fill'),
    fillRect: record('fillRect'),
    strokeRect: record('strokeRect'),
    clearRect: record('clearRect'),
    rect: record('rect'),
    ellipse: record('ellipse'),
    arc: record('arc'),
    fillText: record('fillText'),
    strokeText: record('strokeText'),
    drawImage: record('drawImage'),
    measureText: (text: string) =>
      ({
        width: String(text).length * 7,
        actualBoundingBoxAscent: 8,
        actualBoundingBoxDescent: 2,
      }) as TextMetrics,
    setLineDash: (dash: number[]) => {
      state.lineDash = dash
      record('setLineDash')(dash)
    },
    setTransform: record('setTransform'),
    translate: record('translate'),
    scale: record('scale'),
    clip: record('clip'),
    createLinearGradient(...args: number[]) {
      record('createLinearGradient')(...args)
      return { addColorStop: record('addColorStop') }
    },
  }
  const proxy = new Proxy({ ...api, calls } as Record<string, unknown>, {
    get(target, prop) {
      if (typeof prop !== 'string') return undefined
      if (prop in target) return target[prop]
      return state[prop]
    },
    set(_target, prop, value) {
      if (typeof prop !== 'string') return false
      state[prop] = value
      return true
    },
  })
  return proxy as unknown as Fake2DContext
}

/**
 * Replaces `HTMLCanvasElement.prototype.getContext` so every canvas hands out
 * its own fake context. Returns the per-canvas context map for assertions.
 */
export function stubCanvasContexts(): Map<HTMLCanvasElement, Fake2DContext> {
  const contexts = new Map<HTMLCanvasElement, Fake2DContext>()
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    let ctx = contexts.get(this)
    if (!ctx) {
      ctx = createFake2DContext()
      contexts.set(this, ctx)
    }
    return ctx as unknown as CanvasRenderingContext2D
  } as unknown as typeof HTMLCanvasElement.prototype.getContext
  return contexts
}
