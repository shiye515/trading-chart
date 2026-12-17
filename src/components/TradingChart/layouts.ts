/** Metadata displayed for a saved chart layout. */
export interface ChartLayoutSummary {
  /** Stable identifier used to load or delete this layout. */
  id: string
  /** User-visible layout name. */
  name: string
  /** Last save time in UTC milliseconds. */
  updatedAt: number
}

/** Opaque, versioned JSON content for one saved chart layout. */
export interface ChartLayoutRecord extends ChartLayoutSummary {
  /** Serialized chart-owned settings; storage adapters should treat it as opaque. */
  content: string
}

/** Asynchronous storage used by the chart's save and layout-management controls. */
export interface LayoutStorage {
  /** Return layout metadata for the manager list. */
  list(): Promise<readonly ChartLayoutSummary[]>
  /** Return a saved layout, or null when the id is absent. */
  get(id: string): Promise<ChartLayoutRecord | null>
  /** Store or replace a record using its stable id. */
  save(record: ChartLayoutRecord): Promise<void>
  /** Remove a saved layout by id. */
  delete(id: string): Promise<void>
}

const STORAGE_KEY = '@shiye515/trading-chart:layouts:v1'
const STORAGE_VERSION = 1

/** Creates a stable id for a newly saved layout. Call this in the browser. */
export function createLayoutId(): string {
  try {
    if (
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
    )
      return crypto.randomUUID()
  } catch {
    // Fall through to a local identifier when Web Crypto is restricted.
  }
  return `layout-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

interface StoredLayouts {
  schemaVersion: number
  records: ChartLayoutRecord[]
}

export class LayoutStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'LayoutStorageError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asChartLayoutRecord(value: unknown): ChartLayoutRecord {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    !value.id.trim() ||
    typeof value.name !== 'string' ||
    !value.name.trim() ||
    typeof value.updatedAt !== 'number' ||
    !Number.isFinite(value.updatedAt) ||
    typeof value.content !== 'string'
  )
    throw new LayoutStorageError('Saved chart layout has an invalid record.')
  return {
    id: value.id,
    name: value.name,
    updatedAt: value.updatedAt,
    content: value.content,
  }
}

function readRecords(storage: Storage): ChartLayoutRecord[] {
  let serialized: string | null
  try {
    serialized = storage.getItem(STORAGE_KEY)
  } catch (cause) {
    throw new LayoutStorageError('Could not read saved chart layouts.', {
      cause,
    })
  }
  if (serialized === null) return []

  let value: unknown
  try {
    value = JSON.parse(serialized)
  } catch (cause) {
    throw new LayoutStorageError('Saved chart layouts are not valid JSON.', {
      cause,
    })
  }
  if (!isRecord(value) || value.schemaVersion !== STORAGE_VERSION) {
    throw new LayoutStorageError(
      'Saved chart layouts use an unsupported version.',
    )
  }
  if (!Array.isArray(value.records)) {
    throw new LayoutStorageError(
      'Saved chart layouts have an invalid record list.',
    )
  }
  const records = value.records.map(asChartLayoutRecord)
  if (new Set(records.map(({ id }) => id)).size !== records.length) {
    throw new LayoutStorageError('Saved chart layouts contain duplicate ids.')
  }
  return records
}

function writeRecords(storage: Storage, records: readonly ChartLayoutRecord[]) {
  const envelope: StoredLayouts = {
    schemaVersion: STORAGE_VERSION,
    records: [...records],
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(envelope))
  } catch (cause) {
    throw new LayoutStorageError('Could not write saved chart layouts.', {
      cause,
    })
  }
}

/** Creates a localStorage-backed layout adapter with a namespaced key. */
export function createLocalStorageLayoutStorage(
  storage: Storage,
): LayoutStorage {
  return {
    async list() {
      return readRecords(storage).map(({ id, name, updatedAt }) => ({
        id,
        name,
        updatedAt,
      }))
    },
    async get(id) {
      return readRecords(storage).find((record) => record.id === id) ?? null
    },
    async save(record) {
      const validated = asChartLayoutRecord(record)
      const records = readRecords(storage).filter(
        (existing) => existing.id !== validated.id,
      )
      records.push(validated)
      writeRecords(storage, records)
    },
    async delete(id) {
      const records = readRecords(storage).filter((record) => record.id !== id)
      writeRecords(storage, records)
    },
  }
}

/** Resolves the explicit adapter, default localStorage adapter, or disabled state. */
export function resolveLayoutStorage(
  configured: LayoutStorage | null | undefined,
  browserStorage?: Storage | null,
): LayoutStorage | null {
  if (configured === null) return null
  if (configured !== undefined) return configured
  let storage = browserStorage
  if (storage === undefined) {
    if (typeof window === 'undefined') return null
    try {
      storage = window.localStorage
    } catch {
      return null
    }
  }
  return storage ? createLocalStorageLayoutStorage(storage) : null
}
