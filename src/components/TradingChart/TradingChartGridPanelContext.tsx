import { createContext, useMemo } from 'react'
import type { ReactElement, ReactNode } from 'react'
import type { Interval } from './intervals.js'
import type { TimeRange } from './model.js'
import type { PriceRange } from './scale.js'

export interface TradingChartGridPanelController {
  capture(): string
  prepareRestore(content: string): Promise<() => void>
  canSyncSymbol(): boolean
  getSymbol(): string
  setSyncedSymbol(symbol: string): void
  setSyncedCrosshairTime(time: number | null): void
  setSyncedInterval(interval: Interval): void
  setSyncedPriceRange(range: PriceRange): void
  setSyncedTimeRange(range: TimeRange): void
}

export interface TradingChartGridPanelScopeValue {
  register(controller: TradingChartGridPanelController): () => void
  publishCrosshairTime(time: number | null): void
  publishInterval(interval: Interval): void
  publishPriceRange(range: PriceRange): void
  publishSymbol(symbol: string): void
  publishTimeRange(range: TimeRange): void
  syncCrosshair: boolean
  syncInterval: boolean
  syncPriceScale: boolean
  syncSymbol: boolean
  syncTimeScale: boolean
}

export const TradingChartGridPanelContext =
  createContext<TradingChartGridPanelScopeValue | null>(null)

export interface TradingChartGridPanelScopeProps {
  index: number
  registerPanel: (
    index: number,
    controller: TradingChartGridPanelController | null,
  ) => void
  broadcastCrosshairTime: (index: number, time: number | null) => void
  broadcastInterval: (index: number, interval: Interval) => void
  broadcastPriceRange: (index: number, range: PriceRange) => void
  broadcastSymbol: (index: number, symbol: string) => void
  broadcastTimeRange: (index: number, range: TimeRange) => void
  syncCrosshair: boolean
  syncInterval: boolean
  syncPriceScale: boolean
  syncSymbol: boolean
  syncTimeScale: boolean
  children: ReactNode
}

export function TradingChartGridPanelScope({
  index,
  registerPanel,
  broadcastCrosshairTime,
  broadcastInterval,
  broadcastPriceRange,
  broadcastSymbol,
  broadcastTimeRange,
  syncCrosshair,
  syncInterval,
  syncPriceScale,
  syncSymbol,
  syncTimeScale,
  children,
}: TradingChartGridPanelScopeProps): ReactElement {
  const value = useMemo<TradingChartGridPanelScopeValue>(
    () => ({
      register(controller) {
        registerPanel(index, controller)
        return () => registerPanel(index, null)
      },
      publishCrosshairTime: (time) => broadcastCrosshairTime(index, time),
      publishInterval: (interval) => broadcastInterval(index, interval),
      publishPriceRange: (range) => broadcastPriceRange(index, range),
      publishSymbol: (symbol) => broadcastSymbol(index, symbol),
      publishTimeRange: (range) => broadcastTimeRange(index, range),
      syncCrosshair,
      syncInterval,
      syncPriceScale,
      syncSymbol,
      syncTimeScale,
    }),
    [
      broadcastCrosshairTime,
      broadcastInterval,
      broadcastPriceRange,
      broadcastSymbol,
      broadcastTimeRange,
      index,
      registerPanel,
      syncCrosshair,
      syncInterval,
      syncPriceScale,
      syncSymbol,
      syncTimeScale,
    ],
  )
  return (
    <TradingChartGridPanelContext.Provider value={value}>
      {children}
    </TradingChartGridPanelContext.Provider>
  )
}
