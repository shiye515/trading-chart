export type PriceAlertDirection = 'up' | 'down' | 'either'
export type PriceAlertStatus = 'active' | 'triggered'

export interface PriceAlert {
  id: string
  price: number
  direction: PriceAlertDirection
  status: PriceAlertStatus
  previousClose: number
  triggeredAt?: number
}

export interface PriceAlertUpdate {
  alerts: readonly PriceAlert[]
  triggered: readonly PriceAlert[]
}

export function createPriceAlert(
  id: string,
  price: number,
  direction: PriceAlertDirection,
  referenceClose: number,
): PriceAlert | null {
  if (
    id.trim() === '' ||
    !Number.isFinite(price) ||
    !Number.isFinite(referenceClose)
  )
    return null
  return {
    id,
    price,
    direction,
    status: 'active',
    previousClose: referenceClose,
  }
}

export function advancePriceAlerts(
  alerts: readonly PriceAlert[],
  nextClose: number,
  time: number,
): PriceAlertUpdate {
  if (!Number.isFinite(nextClose) || !Number.isFinite(time))
    return { alerts, triggered: [] }
  const triggered: PriceAlert[] = []
  const next = alerts.map((alert) => {
    if (alert.status === 'triggered') return alert
    const crossedUp =
      alert.previousClose < alert.price && nextClose >= alert.price
    const crossedDown =
      alert.previousClose > alert.price && nextClose <= alert.price
    const crossed =
      alert.direction === 'up'
        ? crossedUp
        : alert.direction === 'down'
          ? crossedDown
          : crossedUp || crossedDown
    if (crossed) {
      const updated: PriceAlert = {
        ...alert,
        status: 'triggered',
        previousClose: nextClose,
        triggeredAt: time,
      }
      triggered.push(updated)
      return updated
    }
    return { ...alert, previousClose: nextClose }
  })
  return { alerts: next, triggered }
}
