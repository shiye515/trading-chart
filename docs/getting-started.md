# Getting started

React component library for trading charts, written in TypeScript and
published to npm.

> Work in progress. The package ships a `TradingChart` candlestick chart and
> a `Hello` placeholder that proves the build pipeline.

## Requirements

- Node.js 22 or later
- pnpm 11 or later

## Setup

```sh
pnpm install
```

## Install

```sh
npm install @shiye515/trading-chart
```

## Usage

The package ships ES module and CommonJS entry points with type
declarations. Your app provides React 18 or 19 and the matching React DOM version.

`TradingChart` renders a candlestick chart with a volume overlay, price and
time axes, a crosshair, and pan/zoom interactions. Without props it shows a
built-in synthetic demo series, so no data feed is required:

```tsx
import { TradingChart, type Bar } from '@shiye515/trading-chart'

const bars: Bar[] = [
  {
    time: 1767225600000,
    open: 100,
    high: 112,
    low: 98,
    close: 110,
    volume: 300,
  },
  {
    time: 1767229200000,
    open: 110,
    high: 113,
    low: 104,
    close: 105,
    volume: 500,
  },
]

export default function App() {
  return (
    <div style={{ height: 760 }}>
      <TradingChart data={bars} symbol="ACME" theme="dark" />
    </div>
  )
}
```

The component fills its parent's width and height. `Bar.time` is the bar
open time in milliseconds (UTC), and bars must be strictly ascending in time.
