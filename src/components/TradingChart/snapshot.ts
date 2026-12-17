export class SnapshotError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause })
    this.name = 'SnapshotError'
  }
}

export interface SnapshotDownloadEnvironment {
  document: Document
  createObjectURL: (blob: Blob) => string
  revokeObjectURL: (url: string) => void
  defer: (callback: () => void) => void
}

export type SnapshotClipboard = Pick<Clipboard, 'write'>
export type SnapshotClipboardItemFactory = (blob: Blob) => ClipboardItem

/** Whether this browser can export a canvas to a PNG blob. */
export function supportsCanvasSnapshot(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.toBlob === 'function'
  )
}

function browserClipboard(): SnapshotClipboard | null {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.clipboard?.write !== 'function'
  )
    return null
  return navigator.clipboard
}

function browserClipboardItemFactory(): SnapshotClipboardItemFactory | null {
  if (typeof ClipboardItem === 'undefined') return null
  return (blob) => new ClipboardItem({ 'image/png': blob })
}

/** Whether PNG clipboard writes are available in the current browser. */
export function supportsClipboardImage(): boolean {
  return !!browserClipboard() && !!browserClipboardItemFactory()
}

/** Composite the current chart canvas layers into a device-resolution PNG. */
export async function createSnapshotBlob(
  mainCanvas: HTMLCanvasElement | null,
  overlayCanvas: HTMLCanvasElement | null,
): Promise<Blob> {
  if (!mainCanvas || !overlayCanvas)
    throw new SnapshotError('The chart canvas is unavailable.')
  if (!(mainCanvas.width > 0 && mainCanvas.height > 0))
    throw new SnapshotError('The chart canvas has no drawable size.')

  let output: HTMLCanvasElement
  try {
    output = document.createElement('canvas')
    output.width = mainCanvas.width
    output.height = mainCanvas.height
    const context = output.getContext('2d')
    if (!context) throw new SnapshotError('Canvas 2D export is unavailable.')
    context.drawImage(mainCanvas, 0, 0, output.width, output.height)
    context.drawImage(overlayCanvas, 0, 0, output.width, output.height)
  } catch (cause) {
    if (cause instanceof SnapshotError) throw cause
    throw new SnapshotError('Could not compose the chart image.', cause)
  }

  return new Promise<Blob>((resolve, reject) => {
    if (typeof output.toBlob !== 'function') {
      reject(new SnapshotError('Canvas PNG export is unavailable.'))
      return
    }
    try {
      output.toBlob((blob) => {
        if (!blob) {
          reject(new SnapshotError('Could not create the chart PNG.'))
        } else {
          resolve(blob)
        }
      }, 'image/png')
    } catch (cause) {
      reject(new SnapshotError('Could not create the chart PNG.', cause))
    }
  })
}

/** Build a filesystem-safe image name from the current instrument and interval. */
export function createSnapshotFilename(
  symbol: string,
  interval: string,
  date = new Date(),
): string {
  const safePart = (value: string) =>
    value.replace(/[^a-z0-9_-]+/gi, '_').replace(/^_+|_+$/g, '') || 'chart'
  const timestamp = date.toISOString().replace(/[:.]/g, '-')
  return `${safePart(symbol)}_${safePart(interval)}_${timestamp}.png`
}

function browserDownloadEnvironment(): SnapshotDownloadEnvironment {
  if (
    typeof document === 'undefined' ||
    typeof URL.createObjectURL !== 'function' ||
    typeof URL.revokeObjectURL !== 'function'
  )
    throw new SnapshotError('Browser downloads are unavailable.')
  return {
    document,
    createObjectURL: (blob) => URL.createObjectURL(blob),
    revokeObjectURL: (url) => URL.revokeObjectURL(url),
    defer: (callback) => {
      window.setTimeout(callback, 0)
    },
  }
}

/** Download a PNG blob and release its temporary object URL after the click. */
export function downloadSnapshotBlob(
  blob: Blob,
  filename: string,
  environment: SnapshotDownloadEnvironment = browserDownloadEnvironment(),
): void {
  let objectUrl: string | null = null
  let link: HTMLAnchorElement | null = null
  try {
    objectUrl = environment.createObjectURL(blob)
    link = environment.document.createElement('a')
    link.href = objectUrl
    link.download = filename
    link.hidden = true
    environment.document.body?.appendChild(link)
    link.click()
  } catch (cause) {
    throw new SnapshotError('Could not download the chart image.', cause)
  } finally {
    link?.remove()
    if (objectUrl)
      environment.defer(() => environment.revokeObjectURL(objectUrl!))
  }
}

/** Write a PNG blob to the browser clipboard. */
export async function copySnapshotBlob(
  blob: Blob,
  clipboard: SnapshotClipboard | null = browserClipboard(),
  createItem: SnapshotClipboardItemFactory | null = browserClipboardItemFactory(),
): Promise<void> {
  if (!clipboard || !createItem)
    throw new SnapshotError('Image clipboard is unavailable.')
  try {
    await clipboard.write([createItem(blob)])
  } catch (cause) {
    throw new SnapshotError('Could not copy the chart image.', cause)
  }
}
