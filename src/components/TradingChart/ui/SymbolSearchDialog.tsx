import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Datafeed, SymbolSearchResult } from '../datafeed.js'
import type { ThemeVariables } from '../theme.js'
import { Dialog } from './Dialog.js'

export interface SymbolSearchDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  datafeed?: Datafeed
  variables: ThemeVariables
  dialogTitle?: string
  searchLabel?: string
  onClose: () => void
  onSelect: (result: SymbolSearchResult) => void
}

export function SymbolSearchDialog({
  open,
  triggerRef,
  datafeed,
  variables,
  dialogTitle = 'Symbol search',
  searchLabel = 'Search symbols',
  onClose,
  onSelect,
}: SymbolSearchDialogProps) {
  const [query, setQuery] = useState('')
  const [searchState, setSearchState] = useState<{
    query: string
    results: readonly SymbolSearchResult[]
    error: boolean
    done: boolean
  }>({ query: '', results: [], error: false, done: true })
  const requestId = useRef(0)
  const normalizedQuery = query.trim()

  useEffect(() => {
    const id = ++requestId.current
    const search = normalizedQuery
    if (!open || !datafeed || !search) return
    void datafeed
      .searchSymbols(search)
      .then((matches) => {
        if (requestId.current === id)
          setSearchState({
            query: search,
            results: matches,
            error: false,
            done: true,
          })
      })
      .catch(() => {
        if (requestId.current === id)
          setSearchState({
            query: search,
            results: [],
            error: true,
            done: true,
          })
      })
    return () => {
      requestId.current += 1
    }
  }, [datafeed, open, normalizedQuery])

  const results =
    searchState.query === normalizedQuery ? searchState.results : []
  const loading = Boolean(
    open &&
    datafeed &&
    normalizedQuery &&
    (searchState.query !== normalizedQuery || !searchState.done),
  )
  const error = searchState.query === normalizedQuery && searchState.error

  return (
    <Dialog
      open={open}
      title={dialogTitle}
      triggerRef={triggerRef}
      onClose={onClose}
      className="tc-symbol-search"
      variables={variables}
    >
      <div className="tc-dialog__body">
        <label className="tc-dialog__field">
          <span>{searchLabel}</span>
          <input
            className="tc-dialog__input"
            type="search"
            autoFocus
            data-dialog-autofocus
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </label>
        {!datafeed && (
          <p className="tc-dialog__empty">
            Symbol search requires a connected datafeed.
          </p>
        )}
        {datafeed && !query.trim() && (
          <p className="tc-dialog__empty">Enter a symbol or company name.</p>
        )}
        {loading && <p role="status">Searching symbols…</p>}
        {error && <p role="alert">Symbol search is unavailable.</p>}
        {datafeed && !loading && !error && query.trim() && !results.length && (
          <p className="tc-dialog__empty">No matching symbols.</p>
        )}
        {results.length > 0 && (
          <ul className="tc-symbol-search__results" aria-label="Search results">
            {results.map((result) => (
              <li key={`${result.exchange}:${result.symbol}`}>
                <button
                  type="button"
                  className="tc-symbol-search__result"
                  aria-label={`${result.symbol} ${result.description} ${result.exchange}`}
                  onClick={() => onSelect(result)}
                >
                  <span>{result.symbol}</span>
                  <span>{result.description}</span>
                  <span>{result.exchange}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
