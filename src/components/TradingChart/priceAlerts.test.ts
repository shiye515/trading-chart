import { describe, expect, it } from 'vitest'
import { advancePriceAlerts, createPriceAlert } from './priceAlerts.js'

describe('price alerts', () => {
  it('creates alerts with a baseline from the latest close', () => {
    expect(createPriceAlert('a1', 101.5, 'up', 100)).toEqual({
      id: 'a1',
      price: 101.5,
      direction: 'up',
      status: 'active',
      previousClose: 100,
    })
    expect(createPriceAlert(' ', 101, 'up', 100)).toBeNull()
    expect(createPriceAlert('a2', Number.NaN, 'up', 100)).toBeNull()
  })

  it('triggers only the configured crossing direction', () => {
    const alerts = [
      createPriceAlert('up', 100, 'up', 99)!,
      createPriceAlert('down', 100, 'down', 101)!,
      createPriceAlert('either', 100, 'either', 99)!,
    ]
    const up = advancePriceAlerts(alerts, 100, 1)
    expect(up.triggered.map((alert) => alert.id)).toEqual([
      'up',
      'down',
      'either',
    ])
    const down = advancePriceAlerts(
      [createPriceAlert('down', 100, 'down', 101)!],
      100,
      2,
    )
    expect(down.triggered.map((alert) => alert.id)).toEqual(['down'])
    const wrongDirections = advancePriceAlerts(
      [
        createPriceAlert('up-wrong-way', 100, 'up', 101)!,
        createPriceAlert('down-wrong-way', 100, 'down', 99)!,
      ],
      100,
      2,
    )
    expect(wrongDirections.triggered).toEqual([])
  })

  it('updates the reference close without triggering when no crossing occurs', () => {
    const alert = createPriceAlert('up', 100, 'up', 95)!
    const first = advancePriceAlerts([alert], 99, 1)
    expect(first.triggered).toEqual([])
    expect(first.alerts[0]?.previousClose).toBe(99)
    const equalityFromAbove = advancePriceAlerts(
      [createPriceAlert('down', 100, 'down', 99)!],
      100,
      2,
    )
    expect(equalityFromAbove.triggered).toEqual([])
  })

  it('does not fire from historical baseline state and triggers once only', () => {
    const alert = createPriceAlert('up', 100, 'up', 101)!
    const noCrossing = advancePriceAlerts([alert], 102, 1)
    expect(noCrossing.triggered).toEqual([])
    const crossing = advancePriceAlerts(noCrossing.alerts, 99, 2)
    expect(crossing.triggered).toEqual([])
    const backUp = advancePriceAlerts(crossing.alerts, 100, 3)
    expect(backUp.triggered).toHaveLength(1)
    expect(backUp.alerts[0]).toMatchObject({
      status: 'triggered',
      triggeredAt: 3,
    })
    const laterCrossing = advancePriceAlerts(backUp.alerts, 98, 4)
    expect(laterCrossing.triggered).toEqual([])
    expect(laterCrossing.alerts[0]?.triggeredAt).toBe(3)
  })

  it('ignores non-finite updates', () => {
    const alert = createPriceAlert('a1', 100, 'either', 99)!
    expect(advancePriceAlerts([alert], Number.NaN, 1)).toEqual({
      alerts: [alert],
      triggered: [],
    })
  })
})
