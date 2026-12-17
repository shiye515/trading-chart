import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'

const run = promisify(execFile)

const consumer = (moduleKind: 'ES module' | 'CommonJS') => `
import type {
  ChartMark,
  Datafeed,
  DatafeedConfiguration,
  MarkRequest,
  TimescaleMark,
} from '@shiye515/trading-chart'

const request: MarkRequest = { from: 0, to: 60_000, interval: '1m' }
const configuration: DatafeedConfiguration = {
  baseInterval: '1m',
  supportsMarks: true,
  supportsTimescaleMarks: true,
}
const barMark: ChartMark = {
  id: 'earnings-1', time: request.from, label: 'E', color: '#f0a000',
  text: ['Quarterly earnings'],
}
const timescaleMark: TimescaleMark = {
  id: 'dividend-1', time: request.from, label: 'D', color: '#2962ff',
  shape: 'diamond', tooltip: ['Cash dividend'],
}
const methods: Pick<Datafeed, 'getMarks' | 'getTimescaleMarks'> = {
  getMarks: async (_info, range) => range.interval === request.interval ? [barMark] : [],
  getTimescaleMarks: async () => [timescaleMark],
}
void [configuration, request, methods, '${moduleKind}']
`

describe('mark type declarations in the packed package', () => {
  it('resolves marker types through both ESM and CommonJS declaration entries', async () => {
    const root = process.cwd()
    const temporary = await mkdtemp(join(root, '.chart-mark-types-'))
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
