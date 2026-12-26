# Getting started

[Open the getting-started live demo](https://shiye515.github.io/trading-chart/feature.html?feature=getting-started).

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
npm install trading-chart-pro
```

## Usage

The package ships ES module and CommonJS entry points with type
declarations. Your app provides React 18 or 19 and the matching React DOM version.

`TradingChart` renders a candlestick chart with a volume overlay, price and
time axes, a crosshair, and pan/zoom interactions. Without props it shows a
built-in synthetic demo series, so no data feed is required.

### `TradingChart` component

```ts
function TradingChart(props: TradingChartProps): JSX.Element
```

All props are optional; see [Chart API](./chart-api.md) for the full prop
reference with types and defaults.

### `Bar` data type

```ts
interface Bar {
  time: number // bar open time in milliseconds (UTC)
  open: number
  high: number
  low: number
  close: number
  volume: number
}
```

`Bar.time` is the bar open time in milliseconds (UTC), and bars must be
strictly ascending in time.

### Minimal demo

```tsx
import { TradingChart, type Bar } from 'trading-chart-pro'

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

### Live data demo

For live data, implement the `Datafeed` interface (see
[Datafeeds](./datafeeds.md) for the full method reference) and pass it via
`datafeed`:

```tsx
import { TradingChart, createSyntheticDatafeed } from 'trading-chart-pro'

export default function LiveApp() {
  return (
    <div style={{ height: 760 }}>
      <TradingChart datafeed={createSyntheticDatafeed()} />
    </div>
  )
}
```

The component fills its parent's width and height.
