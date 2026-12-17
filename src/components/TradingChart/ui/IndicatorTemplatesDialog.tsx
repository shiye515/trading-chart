import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
  type RefObject,
} from 'react'
import type {
  IndicatorDefinition,
  IndicatorConfig,
} from '../indicators/types.js'
import {
  createIndicatorTemplateId,
  type IndicatorTemplateRecord,
  type IndicatorTemplateStorage,
  type IndicatorTemplateSummary,
} from '../indicatorTemplates.js'
import type { ThemeVariables } from '../theme.js'
import { Dialog } from './Dialog.js'

interface TemplateListState {
  open: boolean
  storage: IndicatorTemplateStorage
  status: 'loading' | 'ready' | 'error'
  templates: readonly IndicatorTemplateSummary[]
  error: string | null
}

export interface IndicatorTemplatesDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  storage: IndicatorTemplateStorage | null
  activeIndicators: readonly IndicatorConfig[]
  definitions: readonly IndicatorDefinition[]
  variables: ThemeVariables
  onClose: () => void
  onApply: (template: IndicatorTemplateRecord) => void
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Could not access indicator templates.'
}

const emptyList = (
  open: boolean,
  storage: IndicatorTemplateStorage,
): TemplateListState => ({
  open,
  storage,
  status: 'loading',
  templates: [],
  error: null,
})

/** Accessible manager for reusable, storage-backed indicator configurations. */
export function IndicatorTemplatesDialog({
  open,
  triggerRef,
  storage,
  activeIndicators,
  definitions,
  variables,
  onClose,
  onApply,
}: IndicatorTemplatesDialogProps): ReactElement | null {
  const [listState, setListState] = useState<TemplateListState | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [saveName, setSaveName] = useState('')
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionStatus, setActionStatus] = useState<string | null>(null)
  const generation = useRef(0)
  const currentState =
    open && storage
      ? listState?.open === open && listState.storage === storage
        ? listState
        : emptyList(open, storage)
      : null

  useEffect(() => {
    if (!open || !storage) return
    const request = ++generation.current
    void Promise.resolve()
      .then(() => storage.list())
      .then((templates) => {
        if (generation.current !== request) return
        setListState({ open, storage, status: 'ready', templates, error: null })
      })
      .catch((error: unknown) => {
        if (generation.current !== request) return
        setListState({
          open,
          storage,
          status: 'error',
          templates: [],
          error: errorMessage(error),
        })
      })
    return () => {
      generation.current += 1
    }
  }, [open, storage])

  if (!open) return null

  const refresh = async () => {
    if (!storage) return
    const templates = await storage.list()
    setListState({ open, storage, status: 'ready', templates, error: null })
  }

  const duplicateName = (name: string, exceptId?: string) =>
    currentState?.templates.some(
      (template) =>
        template.id !== exceptId &&
        template.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    ) ?? false

  const saveCurrent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!storage || activeIndicators.length === 0) return
    const name = saveName.trim()
    if (!name) return
    if (duplicateName(name)) {
      setActionError('An indicator template with this name already exists.')
      setActionStatus(null)
      return
    }
    setBusyId('save')
    setActionError(null)
    setActionStatus(null)
    try {
      await storage.save({
        id: createIndicatorTemplateId(),
        name,
        updatedAt: Date.now(),
        indicators: activeIndicators.map(({ definitionId, inputs }) => ({
          definitionId,
          inputs: { ...inputs },
        })),
      })
      await refresh()
      setSaveName('')
      setActionStatus('Indicator template saved.')
    } catch (error) {
      setActionError(errorMessage(error))
    } finally {
      setBusyId(null)
    }
  }

  const rename = async (template: IndicatorTemplateSummary) => {
    const name = renameValue.trim()
    if (!storage || !name) return
    if (duplicateName(name, template.id)) {
      setActionError('An indicator template with this name already exists.')
      setActionStatus(null)
      return
    }
    setBusyId(template.id)
    setActionError(null)
    setActionStatus(null)
    try {
      const record = await storage.get(template.id)
      if (!record)
        throw new Error('The selected indicator template no longer exists.')
      await storage.save({ ...record, name, updatedAt: Date.now() })
      await refresh()
      setRenamingId(null)
      setRenameValue('')
      setActionStatus('Indicator template renamed.')
    } catch (error) {
      setActionError(errorMessage(error))
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (template: IndicatorTemplateSummary) => {
    if (!storage) return
    setBusyId(template.id)
    setActionError(null)
    setActionStatus(null)
    try {
      await storage.delete(template.id)
      await refresh()
      if (renamingId === template.id) setRenamingId(null)
      setActionStatus('Indicator template deleted.')
    } catch (error) {
      setActionError(errorMessage(error))
    } finally {
      setBusyId(null)
    }
  }

  const apply = async (summary: IndicatorTemplateSummary) => {
    if (!storage) return
    setBusyId(summary.id)
    setActionError(null)
    setActionStatus(null)
    try {
      const record = await storage.get(summary.id)
      if (!record)
        throw new Error('The selected indicator template no longer exists.')
      const availableIds = new Set(definitions.map(({ id }) => id))
      const available = record.indicators.filter((entry) =>
        availableIds.has(entry.definitionId),
      )
      if (available.length === 0) {
        setActionError(
          'No indicators in this template are available in this chart.',
        )
        return
      }
      onApply({ ...record, indicators: available })
      setActionStatus(
        available.length === record.indicators.length
          ? 'Indicator template applied.'
          : 'Unavailable indicators were skipped from this template.',
      )
    } catch (error) {
      setActionError(errorMessage(error))
    } finally {
      setBusyId(null)
    }
  }

  const close = () => {
    setSaveName('')
    setRenamingId(null)
    setRenameValue('')
    setActionError(null)
    setActionStatus(null)
    onClose()
  }

  return (
    <Dialog
      open
      title="Indicator templates"
      triggerRef={triggerRef}
      onClose={close}
      className="tc-indicator-template-dialog"
      variables={variables}
    >
      <div className="tc-dialog__body">
        {!storage ? (
          <p role="status">Indicator template storage is unavailable.</p>
        ) : currentState?.status === 'loading' ? (
          <p role="status">Loading indicator templates…</p>
        ) : currentState?.status === 'error' ? (
          <p className="tc-dialog__error" role="alert">
            {currentState.error}
          </p>
        ) : (
          <>
            <form
              className="tc-indicator-template-dialog__save"
              onSubmit={(event) => void saveCurrent(event)}
            >
              <label className="tc-dialog__field">
                <span>Template name</span>
                <input
                  type="text"
                  className="tc-dialog__input"
                  value={saveName}
                  onChange={(event) => setSaveName(event.currentTarget.value)}
                />
              </label>
              <button
                type="submit"
                disabled={
                  busyId !== null ||
                  activeIndicators.length === 0 ||
                  saveName.trim().length === 0
                }
              >
                Save current indicators
              </button>
            </form>
            {activeIndicators.length === 0 && (
              <p className="tc-indicator-template-dialog__hint">
                Add indicators before saving a template.
              </p>
            )}
            {currentState?.templates.length === 0 ? (
              <p className="tc-indicator-template-dialog__empty">
                No saved indicator templates yet.
              </p>
            ) : (
              <ul
                className="tc-indicator-template-list"
                aria-label="Saved indicator templates"
              >
                {currentState?.templates.map((template) => (
                  <li
                    className="tc-indicator-template-list__item"
                    key={template.id}
                  >
                    {renamingId === template.id ? (
                      <form
                        className="tc-indicator-template-list__rename"
                        onSubmit={(event) => {
                          event.preventDefault()
                          void rename(template)
                        }}
                      >
                        <label className="tc-dialog__field">
                          <span>New template name</span>
                          <input
                            type="text"
                            className="tc-dialog__input"
                            aria-label={`New name for ${template.name}`}
                            value={renameValue}
                            onChange={(event) =>
                              setRenameValue(event.currentTarget.value)
                            }
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={
                            busyId !== null || renameValue.trim().length === 0
                          }
                        >
                          Save name
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => {
                            setRenamingId(null)
                            setRenameValue('')
                          }}
                        >
                          Cancel rename
                        </button>
                      </form>
                    ) : (
                      <>
                        <div className="tc-indicator-template-list__metadata">
                          <strong>{template.name}</strong>
                          <span>
                            {template.indicatorCount}{' '}
                            {template.indicatorCount === 1
                              ? 'indicator'
                              : 'indicators'}
                          </span>
                        </div>
                        <div className="tc-indicator-template-list__actions">
                          <button
                            type="button"
                            aria-label={`Apply template ${template.name}`}
                            disabled={busyId !== null}
                            onClick={() => void apply(template)}
                          >
                            Apply
                          </button>
                          <button
                            type="button"
                            aria-label={`Rename template ${template.name}`}
                            disabled={busyId !== null}
                            onClick={() => {
                              setActionError(null)
                              setActionStatus(null)
                              setRenamingId(template.id)
                              setRenameValue(template.name)
                            }}
                          >
                            Rename
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete template ${template.name}`}
                            disabled={busyId !== null}
                            onClick={() => void remove(template)}
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        {actionError && (
          <p className="tc-dialog__error" role="alert">
            {actionError}
          </p>
        )}
        {actionStatus && (
          <p className="tc-indicator-template-dialog__status" role="status">
            {actionStatus}
          </p>
        )}
      </div>
    </Dialog>
  )
}
