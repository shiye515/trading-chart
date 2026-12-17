import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChartLayoutRecord, LayoutStorage } from '../layouts.js'
import { lightTheme, themeVariables } from '../theme.js'
import { ChartLayoutsDialog } from './ChartLayoutsDialog.js'

afterEach(cleanup)

const mainLayout: ChartLayoutRecord = {
  id: 'layout-1',
  name: 'Main view',
  updatedAt: Date.UTC(2026, 11, 15),
  content: '{"schemaVersion":1}',
}

function storage(overrides: Partial<LayoutStorage> = {}): LayoutStorage {
  return {
    async list() {
      return [
        {
          id: mainLayout.id,
          name: mainLayout.name,
          updatedAt: mainLayout.updatedAt,
        },
      ]
    },
    async get(id) {
      return id === mainLayout.id ? mainLayout : null
    },
    async save() {},
    async delete() {},
    ...overrides,
  }
}

function mount(
  storageValue: LayoutStorage | null,
  callbacks: {
    onClose?: () => void
    onLoad?: (layout: ChartLayoutRecord) => Promise<void>
    onDeleted?: (id: string) => void
  } = {},
) {
  const props = {
    open: true,
    triggerRef: createRef<HTMLButtonElement>(),
    storage: storageValue,
    variables: themeVariables(lightTheme),
    onClose: callbacks.onClose ?? vi.fn(),
    onLoad: callbacks.onLoad ?? vi.fn(async () => {}),
    onDeleted: callbacks.onDeleted,
  }
  return { ...render(<ChartLayoutsDialog {...props} />), props }
}

describe('ChartLayoutsDialog', () => {
  it('loads a selected record and closes after it is applied', async () => {
    const onLoad = vi.fn(async () => {})
    const onClose = vi.fn()
    mount(storage(), { onLoad, onClose })
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Main view' }),
    )
    await waitFor(() => expect(onLoad).toHaveBeenCalledWith(mainLayout))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('deletes a selected record and updates the manager list', async () => {
    const onDeleted = vi.fn()
    const removeLayout = vi.fn(async () => {})
    const adapter = storage({ delete: removeLayout })
    mount(adapter, { onDeleted })
    const remove = await screen.findByRole('button', {
      name: 'Delete layout Main view',
    })
    fireEvent.click(remove)
    await waitFor(() => expect(removeLayout).toHaveBeenCalledWith('layout-1'))
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Load layout Main view' }),
      ).toBeNull(),
    )
    expect(onDeleted).toHaveBeenCalledWith('layout-1')
  })

  it('shows empty and unavailable storage states', async () => {
    mount(storage({ list: async () => [] }))
    expect(
      await screen.findByText('No saved chart layouts yet.'),
    ).toBeInTheDocument()
    cleanup()
    mount(null)
    expect(screen.getByRole('status')).toHaveTextContent(
      'Layout storage is unavailable.',
    )
  })

  it('keeps the manager open and shows adapter errors', async () => {
    mount(
      storage({
        list: async () => {
          throw new Error('Storage unavailable')
        },
      }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Storage unavailable',
    )
    expect(
      screen.getByRole('dialog', { name: 'Chart layouts' }),
    ).toBeInTheDocument()
  })
})
