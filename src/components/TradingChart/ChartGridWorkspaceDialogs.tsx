import { useEffect, useState } from 'react'
import type { FormEvent, ReactElement, RefObject } from 'react'
import { Dialog } from './ui/Dialog.js'
import type {
  ChartGridWorkspaceRecord,
  ChartGridWorkspaceStorage,
  ChartGridWorkspaceSummary,
} from './chartGridLayouts.js'

export interface ChartGridWorkspaceDialogsProps {
  saveOpen: boolean
  manageOpen: boolean
  triggerRef: RefObject<HTMLElement | null>
  initialName?: string
  canOverwrite: boolean
  storage: ChartGridWorkspaceStorage | null
  onCloseSave: () => void
  onCloseManage: () => void
  onSave: (name: string, saveAsNew: boolean) => Promise<void>
  onLoad: (record: ChartGridWorkspaceRecord) => Promise<void>
  onDeleted: (id: string) => void
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Could not access chart workspaces.'
}

export function ChartGridWorkspaceDialogs({
  saveOpen,
  manageOpen,
  triggerRef,
  initialName = '',
  canOverwrite,
  storage,
  onCloseSave,
  onCloseManage,
  onSave,
  onLoad,
  onDeleted,
}: ChartGridWorkspaceDialogsProps): ReactElement | null {
  const [name, setName] = useState(initialName)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [listState, setListState] = useState<{
    storage: ChartGridWorkspaceStorage
    status: 'loading' | 'ready' | 'error'
    layouts: readonly ChartGridWorkspaceSummary[]
    error: string | null
  } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    if (!manageOpen || !storage) return
    let active = true
    void storage
      .list()
      .then((records) => {
        if (!active) return
        setListState({
          storage,
          status: 'ready',
          layouts: records,
          error: null,
        })
      })
      .catch((error: unknown) => {
        if (!active) return
        setListState({
          storage,
          status: 'error',
          layouts: [],
          error: errorMessage(error),
        })
      })
    return () => {
      active = false
    }
  }, [manageOpen, storage])

  const currentList = !manageOpen
    ? null
    : !storage
      ? {
          status: 'error' as const,
          layouts: [] as readonly ChartGridWorkspaceSummary[],
          error: 'Chart grid workspace storage is unavailable.',
        }
      : listState?.storage === storage
        ? listState
        : {
            status: 'loading' as const,
            layouts: [] as readonly ChartGridWorkspaceSummary[],
            error: null,
          }

  if (!saveOpen && !manageOpen) return null

  const save = (saveAsNew: boolean) => {
    const trimmed = name.trim()
    if (!trimmed) {
      setSaveError('Enter a workspace name.')
      return
    }
    setSaving(true)
    setSaveError(null)
    void onSave(trimmed, saveAsNew)
      .then(onCloseSave)
      .catch((error: unknown) => setSaveError(errorMessage(error)))
      .finally(() => setSaving(false))
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    save(false)
  }

  const load = async (id: string) => {
    if (!storage) return
    setBusyId(id)
    setActionError(null)
    try {
      const record = await storage.get(id)
      if (!record) throw new Error('The selected workspace no longer exists.')
      await onLoad(record)
      onCloseManage()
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
              layouts: current.layouts.filter((item) => item.id !== id),
            }
          : current,
      )
      onDeleted(id)
    } catch (error) {
      setActionError(errorMessage(error))
    } finally {
      setBusyId(null)
    }
  }

  if (saveOpen)
    return (
      <Dialog
        open
        title="Save chart grid layout"
        triggerRef={triggerRef}
        onClose={onCloseSave}
        className="tc-layout-dialog"
      >
        <form className="tc-layout-save" onSubmit={submit}>
          <label className="tc-layout-save__name">
            Workspace name
            <input
              autoFocus
              data-dialog-autofocus
              autoComplete="off"
              aria-label="Workspace name"
              value={name}
              onChange={(event) => {
                setName(event.currentTarget.value)
                setSaveError(null)
              }}
            />
          </label>
          {saveError && (
            <p className="tc-layout-dialog__error" role="alert">
              {saveError}
            </p>
          )}
          <div className="tc-layout-dialog__actions">
            <button type="button" onClick={onCloseSave} disabled={saving}>
              Cancel
            </button>
            {canOverwrite && (
              <button
                type="button"
                disabled={saving || !name.trim()}
                onClick={() => save(true)}
              >
                Save as new
              </button>
            )}
            <button type="submit" disabled={saving || !name.trim()}>
              {saving ? 'Saving…' : canOverwrite ? 'Save' : 'Save workspace'}
            </button>
          </div>
        </form>
      </Dialog>
    )

  return (
    <Dialog
      open
      title="Chart grid layouts"
      triggerRef={triggerRef}
      onClose={onCloseManage}
      className="tc-layout-dialog"
    >
      {currentList?.status === 'loading' ? (
        <p role="status">Loading chart grid layouts…</p>
      ) : currentList?.status === 'error' ? (
        <p className="tc-layout-dialog__error" role="alert">
          {currentList.error}
        </p>
      ) : currentList?.layouts.length === 0 ? (
        <p className="tc-layout-dialog__empty">
          No saved chart grid layouts yet.
        </p>
      ) : (
        <ul className="tc-layout-list" aria-label="Saved chart grid layouts">
          {currentList?.layouts.map((record) => (
            <li className="tc-layout-list__item" key={record.id}>
              <div className="tc-layout-list__metadata">
                <strong>{record.name}</strong>
                <time dateTime={new Date(record.updatedAt).toISOString()}>
                  {new Date(record.updatedAt).toLocaleString()}
                </time>
              </div>
              <button
                type="button"
                aria-label={`Load workspace ${record.name}`}
                disabled={busyId !== null}
                onClick={() => void load(record.id)}
              >
                Load
              </button>
              <button
                type="button"
                aria-label={`Delete workspace ${record.name}`}
                disabled={busyId !== null}
                onClick={() => void remove(record.id)}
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
