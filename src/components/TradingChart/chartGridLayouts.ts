import type { TradingChartGridLayout } from './TradingChartGrid.js'

export interface ChartGridWorkspaceSummary {
  id: string
  name: string
  updatedAt: number
}

export interface ChartGridWorkspaceRecord extends ChartGridWorkspaceSummary {
  content: string
}

export interface ChartGridWorkspaceStorage {
  list(): Promise<readonly ChartGridWorkspaceSummary[]>
  get(id: string): Promise<ChartGridWorkspaceRecord | null>
  save(record: ChartGridWorkspaceRecord): Promise<void>
  delete(id: string): Promise<void>
}

export interface ChartGridWorkspaceState {
  schemaVersion: 1
  layout: TradingChartGridLayout
  columnSplit: number
  rowSplit: number
  panels: readonly string[]
}

const STORAGE_KEY = '@shiye515/trading-chart:grid-workspaces:v1'
const STORAGE_VERSION = 1
const GRID_LAYOUTS = new Set<TradingChartGridLayout>([
  'single',
  'twoColumns',
  'twoRows',
  'four',
])

export class ChartGridWorkspaceStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ChartGridWorkspaceStorageError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseChartGridWorkspaceState(
  content: string,
): ChartGridWorkspaceState {
  let value: unknown
  try {
    value = JSON.parse(content)
  } catch (cause) {
    throw new ChartGridWorkspaceStorageError(
      'Saved chart grid workspace is not valid JSON.',
      { cause },
    )
  }
  if (
    !isRecord(value) ||
    value.schemaVersion !== STORAGE_VERSION ||
    typeof value.layout !== 'string' ||
    !GRID_LAYOUTS.has(value.layout as TradingChartGridLayout) ||
    typeof value.columnSplit !== 'number' ||
    !Number.isFinite(value.columnSplit) ||
    value.columnSplit < 0.2 ||
    value.columnSplit > 0.8 ||
    typeof value.rowSplit !== 'number' ||
    !Number.isFinite(value.rowSplit) ||
    value.rowSplit < 0.2 ||
    value.rowSplit > 0.8 ||
    !Array.isArray(value.panels) ||
    value.panels.length < 1 ||
    value.panels.some((panel) => typeof panel !== 'string')
  )
    throw new ChartGridWorkspaceStorageError(
      'Saved chart grid workspace has invalid content.',
    )
  return {
    schemaVersion: 1,
    layout: value.layout as TradingChartGridLayout,
    columnSplit: value.columnSplit,
    rowSplit: value.rowSplit,
    panels: [...value.panels] as string[],
  }
}

function validateRecord(value: unknown): ChartGridWorkspaceRecord {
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
    throw new ChartGridWorkspaceStorageError(
      'Saved chart grid workspace has an invalid record.',
    )
  parseChartGridWorkspaceState(value.content)
  return {
    id: value.id,
    name: value.name,
    updatedAt: value.updatedAt,
    content: value.content,
  }
}

function readRecords(storage: Storage): ChartGridWorkspaceRecord[] {
  let serialized: string | null
  try {
    serialized = storage.getItem(STORAGE_KEY)
  } catch (cause) {
    throw new ChartGridWorkspaceStorageError(
      'Could not read chart grid workspaces.',
      { cause },
    )
  }
  if (serialized === null) return []
  let value: unknown
  try {
    value = JSON.parse(serialized)
  } catch (cause) {
    throw new ChartGridWorkspaceStorageError(
      'Chart grid workspaces are not valid JSON.',
      { cause },
    )
  }
  if (
    !isRecord(value) ||
    value.schemaVersion !== STORAGE_VERSION ||
    !Array.isArray(value.records)
  )
    throw new ChartGridWorkspaceStorageError(
      'Chart grid workspaces use an unsupported format.',
    )
  const records = value.records.map(validateRecord)
  if (new Set(records.map(({ id }) => id)).size !== records.length)
    throw new ChartGridWorkspaceStorageError(
      'Chart grid workspaces contain duplicate ids.',
    )
  return records
}

function writeRecords(
  storage: Storage,
  records: readonly ChartGridWorkspaceRecord[],
) {
  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: STORAGE_VERSION, records }),
    )
  } catch (cause) {
    throw new ChartGridWorkspaceStorageError(
      'Could not write chart grid workspaces.',
      { cause },
    )
  }
}

export function createChartGridWorkspaceId(): string {
  try {
    if (
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
    )
      return crypto.randomUUID()
  } catch {
    // Fall through to a local identifier when Web Crypto is restricted.
  }
  return `grid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export function createLocalStorageChartGridWorkspaceStorage(
  storage: Storage,
): ChartGridWorkspaceStorage {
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
      const validated = validateRecord(record)
      const records = readRecords(storage).filter(
        (existing) => existing.id !== validated.id,
      )
      records.push(validated)
      writeRecords(storage, records)
    },
    async delete(id) {
      writeRecords(
        storage,
        readRecords(storage).filter((record) => record.id !== id),
      )
    },
  }
}

export function resolveChartGridWorkspaceStorage(
  configured: ChartGridWorkspaceStorage | null | undefined,
  browserStorage?: Storage | null,
): ChartGridWorkspaceStorage | null {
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
  return storage ? createLocalStorageChartGridWorkspaceStorage(storage) : null
}
