import { describe, expect, it } from 'vitest'
import {
  ChartGridWorkspaceStorageError,
  createLocalStorageChartGridWorkspaceStorage,
  parseChartGridWorkspaceState,
  resolveChartGridWorkspaceStorage,
} from './chartGridLayouts.js'
import type { ChartGridWorkspaceRecord } from './chartGridLayouts.js'

const STORAGE_KEY = '@shiye515/trading-chart:grid-workspaces:v1'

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
      throw new DOMException('quota', 'QuotaExceededError')
    this.values.set(key, String(value))
  }
}

const workspace = (
  id: string,
  name = 'Research view',
): ChartGridWorkspaceRecord => ({
  id,
  name,
  updatedAt: 100,
  content: JSON.stringify({
    schemaVersion: 1,
    layout: 'four',
    columnSplit: 0.6,
    rowSplit: 0.4,
    panels: ['chart-1', 'chart-2'],
  }),
})

describe('chart grid workspace storage', () => {
  it('lists, loads, overwrites and deletes workspaces', async () => {
    const storage = new MemoryStorage()
    const adapter = createLocalStorageChartGridWorkspaceStorage(storage)
    const record = workspace('grid-1')
    expect(await adapter.list()).toEqual([])
    await adapter.save(record)
    expect(await adapter.list()).toEqual([
      { id: record.id, name: record.name, updatedAt: record.updatedAt },
    ])
    expect(await adapter.get(record.id)).toEqual(record)
    await adapter.save({ ...record, name: 'Updated view', updatedAt: 200 })
    expect(await adapter.list()).toHaveLength(1)
    expect((await adapter.get(record.id))?.name).toBe('Updated view')
    await adapter.delete(record.id)
    expect(await adapter.get(record.id)).toBeNull()
  })

  it('rejects malformed envelopes, ids and workspace content', async () => {
    const storage = new MemoryStorage()
    const adapter = createLocalStorageChartGridWorkspaceStorage(storage)
    storage.setItem(STORAGE_KEY, '{bad json')
    await expect(adapter.list()).rejects.toBeInstanceOf(
      ChartGridWorkspaceStorageError,
    )
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: 20, records: [] }),
    )
    await expect(adapter.list()).rejects.toThrow('unsupported format')
    await expect(
      adapter.save({ ...workspace('bad'), content: '{bad}' }),
    ).rejects.toThrow('not valid JSON')
    await expect(adapter.save({ ...workspace(''), id: ' ' })).rejects.toThrow(
      'invalid record',
    )
    const duplicate = workspace('duplicate', 'Second')
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        records: [workspace('duplicate'), duplicate],
      }),
    )
    await expect(adapter.list()).rejects.toThrow('duplicate ids')
  })

  it('reports blocked reads and quota failures', async () => {
    const readBlocked = createLocalStorageChartGridWorkspaceStorage(
      new MemoryStorage('read'),
    )
    await expect(readBlocked.list()).rejects.toThrow('Could not read')
    const writeBlocked = createLocalStorageChartGridWorkspaceStorage(
      new MemoryStorage('write'),
    )
    await expect(writeBlocked.save(workspace('grid-1'))).rejects.toThrow(
      'Could not write',
    )
  })

  it('rejects unsupported ratios, layouts, empty panels and invalid JSON', () => {
    expect(parseChartGridWorkspaceState(workspace('a').content).layout).toBe(
      'four',
    )
    expect(() => parseChartGridWorkspaceState('{bad}')).toThrow(
      'not valid JSON',
    )
    expect(() =>
      parseChartGridWorkspaceState(
        JSON.stringify({
          schemaVersion: 1,
          layout: 'split',
          columnSplit: 0.5,
          rowSplit: 0.5,
          panels: ['one'],
        }),
      ),
    ).toThrow('invalid content')
    expect(() =>
      parseChartGridWorkspaceState(
        JSON.stringify({
          schemaVersion: 1,
          layout: 'single',
          columnSplit: 0.9,
          rowSplit: 0.5,
          panels: [],
        }),
      ),
    ).toThrow('invalid content')
  })

  it('reports blocked browser storage and respects an explicit null', () => {
    expect(resolveChartGridWorkspaceStorage(undefined, null)).toBeNull()
    expect(
      resolveChartGridWorkspaceStorage(null, new MemoryStorage()),
    ).toBeNull()
    expect(
      resolveChartGridWorkspaceStorage(undefined, new MemoryStorage()),
    ).not.toBeNull()
  })
})
