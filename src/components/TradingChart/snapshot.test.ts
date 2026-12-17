import { afterEach, describe, expect, it, vi } from 'vitest'
import { stubCanvasContexts } from '../../test/fake2d.js'
import {
  SnapshotError,
  copySnapshotBlob,
  createSnapshotBlob,
  createSnapshotFilename,
  downloadSnapshotBlob,
  type SnapshotClipboard,
  type SnapshotClipboardItemFactory,
  type SnapshotDownloadEnvironment,
} from './snapshot.js'

const originalToBlob = Object.getOwnPropertyDescriptor(
  HTMLCanvasElement.prototype,
  'toBlob',
)

afterEach(() => {
  if (originalToBlob)
    Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', originalToBlob)
  else Reflect.deleteProperty(HTMLCanvasElement.prototype, 'toBlob')
  vi.restoreAllMocks()
})

function setToBlob(implementation: typeof HTMLCanvasElement.prototype.toBlob) {
  Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
    configurable: true,
    value: implementation,
  })
}

describe('snapshot canvas and file helpers', () => {
  it('composites the main and overlay layers in order at physical pixel size', async () => {
    const contexts = stubCanvasContexts()
    const main = document.createElement('canvas')
    main.width = 640
    main.height = 360
    const overlay = document.createElement('canvas')
    overlay.width = 640
    overlay.height = 360
    const blob = new Blob(['png bytes'], { type: 'image/png' })
    const outputs: HTMLCanvasElement[] = []
    let requestedType = ''
    setToBlob(function (this: HTMLCanvasElement, callback, type) {
      outputs.push(this)
      requestedType = type ?? ''
      callback(blob)
    })

    await expect(createSnapshotBlob(main, overlay)).resolves.toBe(blob)
    const output = outputs[0]!
    expect(output).toMatchObject({ width: 640, height: 360 })
    expect(requestedType).toBe('image/png')
    const drawCalls = contexts
      .get(output)!
      .calls.filter((call) => call.op === 'drawImage')
    expect(drawCalls.map((call) => call.args[0])).toEqual([main, overlay])
    expect(drawCalls.map((call) => call.args.slice(1))).toEqual([
      [0, 0, 640, 360],
      [0, 0, 640, 360],
    ])
  })

  it('rejects missing canvases, empty surfaces and null PNG output', async () => {
    stubCanvasContexts()
    await expect(createSnapshotBlob(null, null)).rejects.toBeInstanceOf(
      SnapshotError,
    )
    const empty = document.createElement('canvas')
    empty.width = 0
    empty.height = 0
    const layer = document.createElement('canvas')
    layer.width = 10
    layer.height = 10
    await expect(createSnapshotBlob(empty, layer)).rejects.toThrow(
      'no drawable size',
    )

    setToBlob((callback) => callback(null))
    await expect(createSnapshotBlob(layer, layer)).rejects.toThrow(
      'Could not create the chart PNG',
    )
  })

  it('downloads the PNG and revokes its temporary object URL', () => {
    const blob = new Blob(['png bytes'], { type: 'image/png' })
    const createObjectURL = vi.fn(() => 'blob:snapshot')
    const revokeObjectURL = vi.fn()
    const defer = vi.fn((callback: () => void) => callback())
    const environment: SnapshotDownloadEnvironment = {
      document,
      createObjectURL,
      revokeObjectURL,
      defer,
    }
    let clickedName = ''
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        clickedName = this.download
      })

    downloadSnapshotBlob(blob, 'DEMO_5m.png', environment)
    expect(createObjectURL).toHaveBeenCalledWith(blob)
    expect(click).toHaveBeenCalledOnce()
    expect(clickedName).toBe('DEMO_5m.png')
    expect(defer).toHaveBeenCalledOnce()
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:snapshot')
  })

  it('copies PNG blobs and reports unsupported or rejected clipboard writes', async () => {
    const blob = new Blob(['png bytes'], { type: 'image/png' })
    const clipboard: SnapshotClipboard = {
      write: vi.fn(async () => {}),
    }
    const item = { type: 'image/png', blob } as unknown as ClipboardItem
    const factory: SnapshotClipboardItemFactory = vi.fn(() => item)
    await copySnapshotBlob(blob, clipboard, factory)
    expect(factory).toHaveBeenCalledWith(blob)
    expect(clipboard.write).toHaveBeenCalledExactlyOnceWith([item])

    await expect(copySnapshotBlob(blob, null, null)).rejects.toThrow(
      'Image clipboard is unavailable',
    )
    const rejected: SnapshotClipboard = {
      write: vi.fn(async () => {
        throw new Error('permission denied')
      }),
    }
    await expect(copySnapshotBlob(blob, rejected, factory)).rejects.toThrow(
      'Could not copy the chart image',
    )
  })

  it('creates sanitized filenames from the symbol and interval', () => {
    expect(
      createSnapshotFilename(
        'A/B:C',
        '5m',
        new Date('2026-12-16T12:34:56.000Z'),
      ),
    ).toBe('A_B_C_5m_2026-12-16T12-34-56-000Z.png')
  })
})
