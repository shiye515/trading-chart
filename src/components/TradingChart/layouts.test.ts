import { describe, expect, it, vi } from 'vitest'
import type { ChartLayoutRecord, LayoutStorage } from './layouts.js'
import {
  LayoutStorageError,
  createLocalStorageLayoutStorage,
  resolveLayoutStorage,
} from './layouts.js'

const STORAGE_KEY = '@shiye515/trading-chart:layouts:v1'

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>()

  constructor(private readonly failOn?: 'read' | 'write') {}

  get length() {
    return this.values.size
  }

  clear() {
    this.values.clear()
  }

  getItem(key: string) {
    if (this.failOn === 'read')
      throw new DOMException('blocked', 'SecurityError')
    return this.values.get(key) ?? null
  }

  key(index: number) {
    return [...this.values.keys()][index] ?? null
  }

  removeItem(key: string) {
    this.values.delete(key)
  }

  setItem(key: string, value: string) {
    if (this.failOn === 'write')
      throw new DOMException('quota exceeded', 'QuotaExceededError')
    this.values.set(key, String(value))
  }
}

const record = (id: string, name: string): ChartLayoutRecord => ({
  id,
  name,
  updatedAt: 100,
  content: '{"schemaVersion":1,"symbol":"DEMO"}',
})

describe('local layout storage', () => {
  it('lists, loads, overwrites and deletes saved records', async () => {
    const storage = new MemoryStorage()
    const adapter = createLocalStorageLayoutStorage(storage)
    const first = record('layout-1', 'Main view')
    expect(await adapter.list()).toEqual([])
    await adapter.save(first)
    expect(await adapter.list()).toEqual([
      { id: first.id, name: first.name, updatedAt: first.updatedAt },
    ])
    expect(await adapter.get(first.id)).toEqual(first)

    const updated = { ...first, name: 'Updated main view', updatedAt: 200 }
    await adapter.save(updated)
    expect(await adapter.list()).toHaveLength(1)
    expect(await adapter.get(first.id)).toEqual(updated)

    await adapter.delete(first.id)
    expect(await adapter.list()).toEqual([])
    expect(await adapter.get(first.id)).toBeNull()
  })

  it('rejects malformed envelopes and damaged layout records', async () => {
    const storage = new MemoryStorage()
    const adapter = createLocalStorageLayoutStorage(storage)
    storage.setItem(STORAGE_KEY, '{invalid json')
    await expect(adapter.list()).rejects.toBeInstanceOf(LayoutStorageError)

    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: 1, records: [{ id: 'broken' }] }),
    )
    await expect(adapter.list()).rejects.toThrow('invalid record')

    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: 99, records: [] }),
    )
    await expect(adapter.list()).rejects.toThrow('unsupported version')
  })

  it('reports localStorage read and quota failures without hiding them', async () => {
    const blocked = createLocalStorageLayoutStorage(new MemoryStorage('read'))
    await expect(blocked.list()).rejects.toThrow('Could not read')

    const quota = createLocalStorageLayoutStorage(new MemoryStorage('write'))
    await expect(
      quota.save(record('layout-2', 'Large layout')),
    ).rejects.toThrow('Could not write')
  })

  it('uses a supplied adapter, defaults to local storage, and respects null', () => {
    const custom: LayoutStorage = {
      list: vi.fn(async () => []),
      get: vi.fn(async () => null),
      save: vi.fn(async () => undefined),
      delete: vi.fn(async () => undefined),
    }
    expect(resolveLayoutStorage(custom, null)).toBe(custom)
    expect(resolveLayoutStorage(null, new MemoryStorage())).toBeNull()
    expect(resolveLayoutStorage(undefined, null)).toBeNull()
    expect(resolveLayoutStorage(undefined, new MemoryStorage())).not.toBeNull()
  })
})
