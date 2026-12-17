import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'

const run = promisify(execFile)

const consumer = (moduleKind: 'ES module' | 'CommonJS') => `
import type {
  ChartLayoutRecord,
  ChartLayoutSummary,
  IndicatorTemplateEntry,
  IndicatorTemplateRecord,
  IndicatorTemplateStorage,
  IndicatorTemplateSummary,
  LayoutStorage,
  TradingChartProps,
} from '@shiye515/trading-chart'

const summary: ChartLayoutSummary = {
  id: 'layout-1',
  name: 'Main view',
  updatedAt: 1,
}
const record: ChartLayoutRecord = { ...summary, content: '{"schemaVersion":1}' }
const storage: LayoutStorage = {
  list: async () => [summary],
  get: async (id) => id === record.id ? record : null,
  save: async () => {},
  delete: async () => {},
}
const templateEntry: IndicatorTemplateEntry = {
  definitionId: 'sma',
  inputs: { length: 20 },
}
const templateSummary: IndicatorTemplateSummary = {
  id: 'template-1',
  name: 'Momentum',
  updatedAt: 1,
  indicatorCount: 1,
}
const template: IndicatorTemplateRecord = {
  id: templateSummary.id,
  name: templateSummary.name,
  updatedAt: templateSummary.updatedAt,
  indicators: [templateEntry],
}
const templateStorage: IndicatorTemplateStorage = {
  list: async () => [templateSummary],
  get: async (id) => id === template.id ? template : null,
  save: async () => {},
  delete: async () => {},
}
const chartProps: TradingChartProps = {
  layoutStorage: storage,
  indicatorTemplateStorage: templateStorage,
}
const disabledProps: TradingChartProps = {
  layoutStorage: null,
  indicatorTemplateStorage: null,
}
void [chartProps, disabledProps, '${moduleKind}']
`

describe('layout storage declarations in the packed package', () => {
  it('resolves layout storage types through ESM and CommonJS declarations', async () => {
    const root = process.cwd()
    const temporary = await mkdtemp(join(root, '.chart-layout-types-'))
    try {
      const esm = join(temporary, 'consumer.mts')
      const cjs = join(temporary, 'consumer.cts')
      await Promise.all([
        writeFile(esm, consumer('ES module')),
        writeFile(cjs, consumer('CommonJS')),
      ])
      await run(
        resolve(root, 'node_modules/.bin/tsc'),
        [
          '--noEmit',
          '--ignoreConfig',
          '--strict',
          '--skipLibCheck',
          '--module',
          'Node16',
          '--moduleResolution',
          'Node16',
          '--target',
          'ES2022',
          '--types',
          'node',
          esm,
          cjs,
        ],
        { cwd: root },
      )
      expect(esm).toContain('.mts')
      expect(cjs).toContain('.cts')
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const output =
        typeof error === 'object' && error !== null
          ? ['stdout', 'stderr']
              .filter((key) => key in error)
              .map((key) => String(error[key as keyof typeof error]))
              .join('\n')
          : ''
      throw new Error(`${message}\n${output}`)
    } finally {
      await rm(temporary, { recursive: true, force: true })
    }
  })
})
