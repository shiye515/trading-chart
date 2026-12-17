import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Datafeed } from '../datafeed.js'
import { lightTheme, themeVariables } from '../theme.js'
import { SymbolSearchDialog } from './SymbolSearchDialog.js'

afterEach(cleanup)

const candidate = {
  symbol: 'ACME',
  description: 'Acme Corp',
  exchange: 'XNAS',
  type: 'stock',
}
const createFeed = (searchSymbols: Datafeed['searchSymbols']): Datafeed => ({
  onReady: async () => ({ baseInterval: '1m' }),
  searchSymbols,
  resolveSymbol: async () => ({
    ...candidate,
    timezone: 'UTC',
    session: '24x7',
    priceScale: 100,
    minMove: 1,
  }),
  getBars: async () => ({ bars: [], noData: true }),
  subscribeBars: () => {},
  unsubscribeBars: () => {},
})

describe('SymbolSearchDialog', () => {
  it('searches locally, lists metadata and returns the chosen symbol', async () => {
    const searchSymbols = vi.fn(async () => [candidate])
    const onSelect = vi.fn()
    render(
      <SymbolSearchDialog
        open
        triggerRef={createRef()}
        datafeed={createFeed(searchSymbols)}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        onSelect={onSelect}
      />,
    )
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search symbols' }),
      { target: { value: 'acme' } },
    )
    expect(
      await screen.findByRole('button', { name: /ACME Acme Corp XNAS/ }),
    ).toBeInTheDocument()
    expect(searchSymbols).toHaveBeenCalledWith('acme')
    fireEvent.click(screen.getByRole('button', { name: /ACME Acme Corp XNAS/ }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(candidate)
  })

  it('keeps the newest query and ignores late responses', async () => {
    const pending: Array<(value: readonly (typeof candidate)[]) => void> = []
    const search = vi.fn(
      () =>
        new Promise<readonly (typeof candidate)[]>((resolve) =>
          pending.push(resolve),
        ),
    )
    render(
      <SymbolSearchDialog
        open
        triggerRef={createRef()}
        datafeed={createFeed(search)}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        onSelect={() => {}}
      />,
    )
    const input = screen.getByRole('searchbox', { name: 'Search symbols' })
    fireEvent.change(input, { target: { value: 'old' } })
    await waitFor(() => expect(pending).toHaveLength(1))
    fireEvent.change(input, { target: { value: 'new' } })
    await waitFor(() => expect(pending).toHaveLength(2))
    await act(async () => pending[0]([candidate]))
    expect(
      screen.queryByRole('button', { name: /ACME Acme Corp/ }),
    ).not.toBeInTheDocument()
    await act(async () => pending[1]([candidate]))
    expect(
      await screen.findByRole('button', { name: /ACME Acme Corp/ }),
    ).toBeInTheDocument()
  })

  it('explains the no-feed state without issuing a network request', () => {
    render(
      <SymbolSearchDialog
        open
        triggerRef={createRef()}
        variables={themeVariables(lightTheme)}
        onClose={() => {}}
        onSelect={() => {}}
      />,
    )
    expect(
      screen.getByText(/requires a connected datafeed/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('searchbox', { name: 'Search symbols' }),
    ).toBeInTheDocument()
  })

  it('supports a comparison title and search label', () => {
    render(
      <SymbolSearchDialog
        open
        triggerRef={createRef()}
        datafeed={createFeed(async () => [candidate])}
        variables={themeVariables(lightTheme)}
        dialogTitle="Compare symbols"
        searchLabel="Search comparison symbols"
        onClose={() => {}}
        onSelect={() => {}}
      />,
    )
    expect(
      screen.getByRole('dialog', { name: 'Compare symbols' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('searchbox', { name: 'Search comparison symbols' }),
    ).toBeInTheDocument()
  })
})
