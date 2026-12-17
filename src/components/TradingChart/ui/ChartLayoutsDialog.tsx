import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
} from 'react'
import type {
  ChartLayoutRecord,
  ChartLayoutSummary,
  LayoutStorage,
} from '../layouts.js'
import type { ThemeVariables } from '../theme.js'
import { Dialog } from './Dialog.js'

interface LayoutListState {
  open: boolean
  storage: LayoutStorage
  status: 'loading' | 'ready' | 'error'
  layouts: readonly ChartLayoutSummary[]
  error: string | null
}

export interface ChartLayoutsDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  storage: LayoutStorage | null
  variables: ThemeVariables
  onClose: () => void
  onLoad: (layout: ChartLayoutRecord) => Promise<void>
  onDeleted?: (id: string) => void
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Could not access saved layouts.'
}

/** Accessible manager for saved layouts backed by the configured adapter. */
export function ChartLayoutsDialog({
  open,
  triggerRef,
  storage,
  variables,
  onClose,
  onLoad,
  onDeleted,
}: ChartLayoutsDialogProps): ReactElement | null {
  const [listState, setListState] = useState<LayoutListState | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const generation = useRef(0)
  const currentState =
    open && storage
      ? listState?.open === open && listState.storage === storage
        ? listState
        : {
            open,
            storage,
            status: 'loading' as const,
            layouts: [] as readonly ChartLayoutSummary[],
            error: null,
          }
      : null

  useEffect(() => {
    if (!open || !storage) return
    const request = ++generation.current
    void Promise.resolve()
      .then(() => storage.list())
      .then((layouts) => {
        if (generation.current !== request) return
        setListState({ open, storage, status: 'ready', layouts, error: null })
      })
      .catch((error: unknown) => {
        if (generation.current !== request) return
        setListState({
          open,
          storage,
          status: 'error',
          layouts: [],
          error: errorMessage(error),
        })
      })
    return () => {
      generation.current += 1
    }
  }, [open, storage])

  if (!open) return null

  const load = async (id: string) => {
    if (!storage) return
    setBusyId(id)
    setActionError(null)
    try {
      const layout = await storage.get(id)
      if (!layout) throw new Error('The selected layout no longer exists.')
      await onLoad(layout)
      onClose()
    } catch (error) {
      setActionError(errorMessage(error))
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (id: string) => {
    if (!storage) return
    setBusyId(id)
    setActionError(null)
    try {
      await storage.delete(id)
      setListState((current) =>
        current?.storage === storage
          ? {
              ...current,
              layouts: current.layouts.filter((layout) => layout.id !== id),
            }
          : current,
      )
      onDeleted?.(id)
    } catch (error) {
      setActionError(errorMessage(error))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Dialog
      open
      title="Chart layouts"
      triggerRef={triggerRef}
      onClose={onClose}
      className="tc-layout-dialog"
      variables={variables}
    >
      {!storage ? (
        <p role="status">Layout storage is unavailable.</p>
      ) : currentState?.status === 'loading' ? (
        <p role="status">Loading chart layouts…</p>
      ) : currentState?.status === 'error' ? (
        <p className="tc-layout-dialog__error" role="alert">
          {currentState.error}
        </p>
      ) : currentState?.layouts.length === 0 ? (
        <p className="tc-layout-dialog__empty">No saved chart layouts yet.</p>
      ) : (
        <ul className="tc-layout-list" aria-label="Saved chart layouts">
          {currentState?.layouts.map((layout) => (
            <li className="tc-layout-list__item" key={layout.id}>
              <div className="tc-layout-list__metadata">
                <strong>{layout.name}</strong>
                <time dateTime={new Date(layout.updatedAt).toISOString()}>
                  {new Date(layout.updatedAt).toLocaleString()}
                </time>
              </div>
              <button
                type="button"
                aria-label={`Load layout ${layout.name}`}
                disabled={busyId !== null}
                onClick={() => void load(layout.id)}
              >
                Load
              </button>
              <button
                type="button"
                aria-label={`Delete layout ${layout.name}`}
                disabled={busyId !== null}
                onClick={() => void remove(layout.id)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
      {actionError && (
        <p className="tc-layout-dialog__error" role="alert">
          {actionError}
        </p>
      )}
    </Dialog>
  )
}
