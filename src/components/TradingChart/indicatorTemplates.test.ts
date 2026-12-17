import { describe, expect, it } from 'vitest'
import {
  createLocalStorageIndicatorTemplateStorage,
  IndicatorTemplateStorageError,
  resolveIndicatorTemplateStorage,
} from './indicatorTemplates.js'

function memoryStorage(): Storage {
  const entries = new Map<string, string>()
  return {
    get length() {
      return entries.size
    },
    clear() {
      entries.clear()
    },
    getItem(key) {
      return entries.get(key) ?? null
    },
    key(index) {
      return [...entries.keys()][index] ?? null
    },
    removeItem(key) {
      entries.delete(key)
    },
    setItem(key, value) {
      entries.set(key, value)
    },
  }
}

const template = (id = 'tpl-1', name = 'Momentum') => ({
  id,
  name,
  updatedAt: 123,
  indicators: [
    { definitionId: 'sma', inputs: { length: 14 } },
    { definitionId: 'rsi', inputs: { length: 7 } },
  ],
})

describe('indicator template storage', () => {
  it('round-trips templates, returns summaries and deletes by id', async () => {
    const storage = createLocalStorageIndicatorTemplateStorage(memoryStorage())
    await storage.save(template())

    expect(await storage.list()).toEqual([
      { id: 'tpl-1', name: 'Momentum', updatedAt: 123, indicatorCount: 2 },
    ])
    expect(await storage.get('tpl-1')).toEqual(template())
    await storage.delete('tpl-1')
    expect(await storage.list()).toEqual([])
  })

  it('rejects duplicate names but allows replacing the same record', async () => {
    const storage = createLocalStorageIndicatorTemplateStorage(memoryStorage())
    await storage.save(template('one', 'Momentum'))
    await expect(storage.save(template('two', 'momentum'))).rejects.toThrow(
      'name already exists',
    )
    await storage.save({ ...template('one', 'Momentum'), updatedAt: 456 })
    expect(await storage.get('one')).toMatchObject({ updatedAt: 456 })
  })

  it('reports corrupt versioned data and invalid entries', async () => {
    const storage = memoryStorage()
    const adapter = createLocalStorageIndicatorTemplateStorage(storage)
    storage.setItem('@shiye515/trading-chart:indicator-templates:v1', '{bad')
    await expect(adapter.list()).rejects.toThrow('not valid JSON')
    storage.setItem(
      '@shiye515/trading-chart:indicator-templates:v1',
      JSON.stringify({ schemaVersion: 99, templates: [] }),
    )
    await expect(adapter.list()).rejects.toThrow('unsupported version')
    await expect(
      adapter.save({
        ...template(),
        indicators: [{ definitionId: 'sma', inputs: { length: Number.NaN } }],
      }),
    ).rejects.toThrow('invalid input value')
  })

  it('returns accessible errors when browser storage throws', async () => {
    const broken: Storage = {
      get length(): number {
        throw new Error('blocked')
      },
      clear() {},
      getItem() {
        throw new Error('blocked')
      },
      key() {
        return null
      },
      removeItem() {},
      setItem() {
        throw new Error('blocked')
      },
    }
    const adapter = createLocalStorageIndicatorTemplateStorage(broken)
    await expect(adapter.list()).rejects.toBeInstanceOf(
      IndicatorTemplateStorageError,
    )
    await expect(adapter.save(template())).rejects.toBeInstanceOf(
      IndicatorTemplateStorageError,
    )
  })

  it('resolves custom, disabled and browser adapters', () => {
    const custom = createLocalStorageIndicatorTemplateStorage(memoryStorage())
    expect(resolveIndicatorTemplateStorage(custom)).toBe(custom)
    expect(resolveIndicatorTemplateStorage(null)).toBeNull()
    expect(resolveIndicatorTemplateStorage(undefined, null)).toBeNull()
    expect(
      resolveIndicatorTemplateStorage(undefined, memoryStorage()),
    ).not.toBeNull()
  })
})
