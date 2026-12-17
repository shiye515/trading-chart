export interface IndicatorTemplateEntry {
  definitionId: string
  inputs: Readonly<Record<string, number>>
}

export interface IndicatorTemplateSummary {
  id: string
  name: string
  updatedAt: number
  indicatorCount: number
}

export interface IndicatorTemplateRecord {
  id: string
  name: string
  updatedAt: number
  indicators: readonly IndicatorTemplateEntry[]
}

export interface IndicatorTemplateStorage {
  list(): Promise<readonly IndicatorTemplateSummary[]>
  get(id: string): Promise<IndicatorTemplateRecord | null>
  save(template: IndicatorTemplateRecord): Promise<void>
  delete(id: string): Promise<void>
}

export class IndicatorTemplateStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'IndicatorTemplateStorageError'
  }
}

const STORAGE_KEY = '@shiye515/trading-chart:indicator-templates:v1'
const STORAGE_VERSION = 1

interface StoredTemplates {
  schemaVersion: typeof STORAGE_VERSION
  templates: IndicatorTemplateRecord[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validName(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function cloneEntry(value: unknown): IndicatorTemplateEntry {
  if (
    !isRecord(value) ||
    !validName(value.definitionId) ||
    !isRecord(value.inputs)
  )
    throw new IndicatorTemplateStorageError(
      'Indicator template has an invalid indicator entry.',
    )
  const inputs: Record<string, number> = {}
  for (const [key, input] of Object.entries(value.inputs)) {
    if (!validName(key) || typeof input !== 'number' || !Number.isFinite(input))
      throw new IndicatorTemplateStorageError(
        'Indicator template has an invalid input value.',
      )
    inputs[key] = input
  }
  return { definitionId: value.definitionId, inputs }
}

function cloneTemplate(value: unknown): IndicatorTemplateRecord {
  if (
    !isRecord(value) ||
    !validName(value.id) ||
    !validName(value.name) ||
    typeof value.updatedAt !== 'number' ||
    !Number.isFinite(value.updatedAt) ||
    !Array.isArray(value.indicators) ||
    value.indicators.length === 0
  )
    throw new IndicatorTemplateStorageError(
      'Indicator template has an invalid record.',
    )
  return {
    id: value.id,
    name: value.name.trim(),
    updatedAt: value.updatedAt,
    indicators: value.indicators.map(cloneEntry),
  }
}

function readTemplates(storage: Storage): IndicatorTemplateRecord[] {
  let serialized: string | null
  try {
    serialized = storage.getItem(STORAGE_KEY)
  } catch (cause) {
    throw new IndicatorTemplateStorageError(
      'Could not read indicator templates.',
      { cause },
    )
  }
  if (serialized === null) return []

  let value: unknown
  try {
    value = JSON.parse(serialized)
  } catch (cause) {
    throw new IndicatorTemplateStorageError(
      'Indicator templates are not valid JSON.',
      { cause },
    )
  }
  if (!isRecord(value) || value.schemaVersion !== STORAGE_VERSION) {
    throw new IndicatorTemplateStorageError(
      'Indicator templates use an unsupported version.',
    )
  }
  if (!Array.isArray(value.templates)) {
    throw new IndicatorTemplateStorageError(
      'Indicator templates have an invalid list.',
    )
  }
  const templates = value.templates.map(cloneTemplate)
  const ids = new Set(templates.map(({ id }) => id))
  const names = templates.map(({ name }) => name.toLocaleLowerCase())
  if (ids.size !== templates.length || new Set(names).size !== names.length) {
    throw new IndicatorTemplateStorageError(
      'Indicator templates contain duplicate ids or names.',
    )
  }
  return templates
}

function writeTemplates(
  storage: Storage,
  templates: readonly IndicatorTemplateRecord[],
) {
  const envelope: StoredTemplates = {
    schemaVersion: STORAGE_VERSION,
    templates: templates.map((template) => cloneTemplate(template)),
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(envelope))
  } catch (cause) {
    throw new IndicatorTemplateStorageError(
      'Could not write indicator templates.',
      { cause },
    )
  }
}

/** Creates a localStorage-backed indicator template adapter. */
export function createLocalStorageIndicatorTemplateStorage(
  storage: Storage,
): IndicatorTemplateStorage {
  return {
    async list() {
      return readTemplates(storage).map(
        ({ id, name, updatedAt, indicators }) => ({
          id,
          name,
          updatedAt,
          indicatorCount: indicators.length,
        }),
      )
    },
    async get(id) {
      return (
        readTemplates(storage).find((template) => template.id === id) ?? null
      )
    },
    async save(template) {
      const valid = cloneTemplate(template)
      const templates = readTemplates(storage)
      const duplicateName = templates.find(
        (existing) =>
          existing.id !== valid.id &&
          existing.name.toLocaleLowerCase() === valid.name.toLocaleLowerCase(),
      )
      if (duplicateName)
        throw new IndicatorTemplateStorageError(
          'An indicator template with this name already exists.',
        )
      writeTemplates(storage, [
        ...templates.filter((existing) => existing.id !== valid.id),
        valid,
      ])
    },
    async delete(id) {
      writeTemplates(
        storage,
        readTemplates(storage).filter((template) => template.id !== id),
      )
    },
  }
}

/** Resolves a custom adapter, the default browser store, or a disabled state. */
export function resolveIndicatorTemplateStorage(
  configured: IndicatorTemplateStorage | null | undefined,
  browserStorage?: Storage | null,
): IndicatorTemplateStorage | null {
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
  return storage ? createLocalStorageIndicatorTemplateStorage(storage) : null
}

export function createIndicatorTemplateId(): string {
  try {
    if (
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
    )
      return crypto.randomUUID()
  } catch {
    // Fall through to a local identifier when Web Crypto is restricted.
  }
  return `indicator-template-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2)}`
}
