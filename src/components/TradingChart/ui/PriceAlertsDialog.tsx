import { useState, type ReactElement, type RefObject } from 'react'
import { formatValue } from '../format.js'
import type { PriceAlert, PriceAlertDirection } from '../priceAlerts.js'
import type { ThemeVariables } from '../theme.js'
import { Dialog } from './Dialog.js'

export interface PriceAlertsDialogProps {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  variables: ThemeVariables
  initialPrice: number | null
  alerts: readonly PriceAlert[]
  pricePrecision?: number
  onClose: () => void
  onCreate: (price: number, direction: PriceAlertDirection) => void
  onRemove: (id: string) => void
}

/** Creates and lists chart-local close-crossing alerts. */
export function PriceAlertsDialog({
  open,
  triggerRef,
  variables,
  initialPrice,
  alerts,
  pricePrecision,
  onClose,
  onCreate,
  onRemove,
}: PriceAlertsDialogProps): ReactElement | null {
  const [draftPrice, setDraftPrice] = useState(() =>
    initialPrice === null ? '' : String(initialPrice),
  )
  const [direction, setDirection] = useState<PriceAlertDirection>('either')

  const numericPrice = Number(draftPrice)
  const validPrice = draftPrice.trim() !== '' && Number.isFinite(numericPrice)

  return (
    <Dialog
      open={open}
      title="Price alerts"
      triggerRef={triggerRef}
      variables={variables}
      onClose={onClose}
      className="tc-price-alerts"
    >
      <div className="tc-dialog__body">
        <form
          className="tc-price-alerts__form"
          onSubmit={(event) => {
            event.preventDefault()
            if (validPrice) onCreate(numericPrice, direction)
          }}
        >
          <label className="tc-dialog__field">
            <span>Alert price</span>
            <input
              autoFocus
              data-dialog-autofocus
              aria-label="Alert price"
              className="tc-dialog__input"
              type="number"
              step="any"
              value={draftPrice}
              onChange={(event) => setDraftPrice(event.currentTarget.value)}
            />
          </label>
          <label className="tc-dialog__field">
            <span>Crossing direction</span>
            <select
              aria-label="Crossing direction"
              className="tc-dialog__input"
              value={direction}
              onChange={(event) =>
                setDirection(event.currentTarget.value as PriceAlertDirection)
              }
            >
              <option value="up">Crosses up</option>
              <option value="down">Crosses down</option>
              <option value="either">Crosses either direction</option>
            </select>
          </label>
          <button type="submit" disabled={!validPrice}>
            Create price alert
          </button>
        </form>
        <h3>Current price alerts</h3>
        {alerts.length === 0 ? (
          <p>No price alerts yet.</p>
        ) : (
          <ul aria-label="Price alerts" className="tc-price-alerts__list">
            {alerts.map((alert) => (
              <li key={alert.id} className="tc-price-alerts__item">
                <span>
                  {formatValue(alert.price, pricePrecision)} ·{' '}
                  {alert.direction === 'up'
                    ? 'Crosses up'
                    : alert.direction === 'down'
                      ? 'Crosses down'
                      : 'Crosses either direction'}{' '}
                  · {alert.status === 'active' ? 'Active' : 'Triggered'}
                </span>
                <button
                  type="button"
                  aria-label={`Remove price alert ${formatValue(alert.price, pricePrecision)}`}
                  onClick={() => onRemove(alert.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
