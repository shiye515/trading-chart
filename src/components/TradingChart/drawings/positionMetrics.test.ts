import { describe, expect, it } from 'vitest'
import {
  calculatePositionMetrics,
  formatPositionLabel,
} from './positionMetrics.js'

describe('position metrics', () => {
  it('derives a Long target and 2R statistics from entry and stop', () => {
    const metrics = calculatePositionMetrics('long', 100, 95)
    expect(metrics).toEqual({
      direction: 'long',
      entryPrice: 100,
      stopPrice: 95,
      targetPrice: 110,
      riskDistance: 5,
      rewardDistance: 10,
      riskPercent: 5,
      rewardPercent: 10,
      riskRewardRatio: 2,
    })
    expect(formatPositionLabel(metrics!)).toBe(
      'Risk 5.00 (5.00%) · Reward 10.00 (10.00%) · R:R 2:1',
    )
  })

  it('derives a Short target and direction-aware risk/reward', () => {
    const metrics = calculatePositionMetrics('short', 100, 105)
    expect(metrics).toMatchObject({
      targetPrice: 90,
      riskDistance: 5,
      rewardDistance: 10,
      riskPercent: 5,
      rewardPercent: 10,
      riskRewardRatio: 2,
    })
  })

  it('rejects stop prices on the wrong side and zero risk', () => {
    expect(calculatePositionMetrics('long', 100, 100)).toBeNull()
    expect(calculatePositionMetrics('long', 100, 101)).toBeNull()
    expect(calculatePositionMetrics('short', 100, 100)).toBeNull()
    expect(calculatePositionMetrics('short', 100, 99)).toBeNull()
  })

  it('rejects a nonpositive projected level on logarithmic scales', () => {
    expect(calculatePositionMetrics('short', 100, 40, 'log')).toBeNull()
    expect(calculatePositionMetrics('long', 100, 95, 'log')?.targetPrice).toBe(
      110,
    )
  })

  it('omits percentage when entry price is not positive', () => {
    const metrics = calculatePositionMetrics('long', -10, -12)
    expect(metrics?.riskPercent).toBeNull()
    expect(metrics?.rewardPercent).toBeNull()
    expect(formatPositionLabel(metrics!)).toBe(
      'Risk 2.00 · Reward 4.00 · R:R 2:1',
    )
  })
})
