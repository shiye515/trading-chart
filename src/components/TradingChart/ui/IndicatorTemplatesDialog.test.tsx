import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { createRef, type ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  IndicatorDefinition,
  IndicatorConfig,
} from '../indicators/types.js'
import type {
  IndicatorTemplateRecord,
  IndicatorTemplateStorage,
} from '../indicatorTemplates.js'
import { themeVariables, lightTheme } from '../theme.js'
import { IndicatorTemplatesDialog } from './IndicatorTemplatesDialog.js'

afterEach(cleanup)

const definition: IndicatorDefinition = {
  id: 'sma',
  name: 'Simple Moving Average',
  shortName: 'SMA',
  pane: 'overlay',
  inputs: [
    { id: 'length', name: 'Length', default: 9, min: 1, max: 200, step: 1 },
  ],
  plots: [{ id: 'value', name: 'Value', type: 'line', color: '#2962ff' }],
  calculate: (bars) =>
    bars.map((bar) => ({ time: bar.time, values: { value: bar.close } })),
}

const activeIndicators: IndicatorConfig[] = [
  { instanceId: 'sma-one', definitionId: 'sma', inputs: { length: 14 } },
  { instanceId: 'sma-two', definitionId: 'sma', inputs: { length: 28 } },
]

function memoryStorage(initial: IndicatorTemplateRecord[] = []) {
  const records = [...initial]
  const storage: IndicatorTemplateStorage = {
    async list() {
      return records.map(({ id, name, updatedAt, indicators }) => ({
        id,
        name,
        updatedAt,
        indicatorCount: indicators.length,
      }))
    },
    async get(id) {
      return records.find((record) => record.id === id) ?? null
    },
    async save(record) {
      const index = records.findIndex((item) => item.id === record.id)
      if (index === -1) records.push(record)
      else records[index] = record
    },
    async delete(id) {
      const index = records.findIndex((record) => record.id === id)
      if (index !== -1) records.splice(index, 1)
    },
  }
  return { storage, records }
}

const renderDialog = (
  props: Partial<ComponentProps<typeof IndicatorTemplatesDialog>> = {},
) =>
  render(
    <IndicatorTemplatesDialog
      open
      triggerRef={createRef<HTMLButtonElement>()}
      storage={memoryStorage().storage}
      activeIndicators={activeIndicators}
      definitions={[definition]}
      variables={themeVariables(lightTheme)}
      onClose={() => {}}
      onApply={() => {}}
      {...props}
    />,
  )

describe('IndicatorTemplatesDialog', () => {
  it('saves, applies, renames and deletes a reusable template', async () => {
    const { storage, records } = memoryStorage()
    const onApply = vi.fn()
    renderDialog({ storage, onApply })

    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Template name' }),
      { target: { value: 'Momentum' } },
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Save current indicators' }),
    )
    await screen.findByRole('button', { name: 'Apply template Momentum' })
    expect(records[0]?.indicators).toEqual([
      { definitionId: 'sma', inputs: { length: 14 } },
      { definitionId: 'sma', inputs: { length: 28 } },
    ])

    fireEvent.click(
      screen.getByRole('button', { name: 'Apply template Momentum' }),
    )
    await waitFor(() => expect(onApply).toHaveBeenCalledOnce())
    expect(onApply.mock.calls[0]?.[0].indicators).toEqual(
      records[0]?.indicators,
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Indicator template applied.',
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Rename template Momentum' }),
    )
    fireEvent.change(
      screen.getByRole('textbox', { name: 'New name for Momentum' }),
      { target: { value: 'Trend' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save name' }))
    await screen.findByRole('button', { name: 'Apply template Trend' })
    expect(records[0]?.name).toBe('Trend')

    fireEvent.click(
      screen.getByRole('button', { name: 'Delete template Trend' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Apply template Trend' }),
      ).toBeNull(),
    )
    expect(records).toHaveLength(0)
  })

  it('rejects duplicate names and reports unavailable definitions when applying', async () => {
    const record: IndicatorTemplateRecord = {
      id: 'saved',
      name: 'Existing',
      updatedAt: 1,
      indicators: [
        { definitionId: 'sma', inputs: { length: 20 } },
        { definitionId: 'missing', inputs: {} },
      ],
    }
    const { storage, records } = memoryStorage([record])
    const onApply = vi.fn()
    renderDialog({ storage, onApply })

    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Template name' }),
      { target: { value: 'existing' } },
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Save current indicators' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('already exists')
    expect(records).toHaveLength(1)

    fireEvent.click(
      screen.getByRole('button', { name: 'Apply template Existing' }),
    )
    await waitFor(() => expect(onApply).toHaveBeenCalledOnce())
    expect(onApply.mock.calls[0]?.[0].indicators).toEqual([
      { definitionId: 'sma', inputs: { length: 20 } },
    ])
    expect(screen.getByRole('status')).toHaveTextContent(
      'Unavailable indicators',
    )
  })

  it('keeps the chart available when storage fails or is unavailable', async () => {
    const failing: IndicatorTemplateStorage = {
      async list() {
        throw new Error('storage unavailable')
      },
      async get() {
        return null
      },
      async save() {},
      async delete() {},
    }
    renderDialog({ storage: failing })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'storage unavailable',
    )
    cleanup()
    renderDialog({ storage: null })
    expect(screen.getByRole('status')).toHaveTextContent(
      'storage is unavailable',
    )
  })
})
