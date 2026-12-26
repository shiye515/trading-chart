# trading-chart-pro

React component library for trading charts.

## Documentation

### Live demos

- [Demo navigation](https://shiye515.github.io/trading-chart/) — focused demos for each feature guide.
- [Minimal chart](https://shiye515.github.io/trading-chart/minimal.html) — smallest usable chart with synthetic data.
- [Full PC playground](https://shiye515.github.io/trading-chart/pc/) — the original multi-chart playground.
- [Mobile debug page](https://shiye515.github.io/trading-chart/mobile.html)

### Start here

- [Getting started](docs/getting-started.md) — requirements, installation and first chart.
- [Chart API](docs/chart-api.md) — component props, events and intervals.

### Chart features

- [Multi-chart grids](docs/multi-chart.md) — workspaces and linked panels.
- [Datafeeds and symbols](docs/datafeeds.md) — history, streaming and symbol search.
- [Chart configuration](docs/chart-configuration.md) — sessions, timezones, chart styles and price scales.
- [Indicators](docs/indicators.md) — built-in and custom studies, panes and templates.
- [Drawing tools](docs/drawing-tools.md) — drawing, annotation and object management.
- [Measurement tools](docs/measurement-tools.md) — measurements, ranges and position tools.
- [Chart interactions](docs/interactions.md) — navigation, mobile input, dialogs and quick search.
- [Layouts and export](docs/layouts-and-export.md) — saved layouts, snapshots and CSV export.

### Development

- [Development](docs/development.md) — quality checks and local Playground.

## Minimal usage

```tsx
import { TradingChart } from 'trading-chart-pro'

export function App() {
  return (
    <div style={{ height: 640 }}>
      <TradingChart />
    </div>
  )
}
```

The built-in chart uses offline synthetic data. The [minimal online demo](https://shiye515.github.io/trading-chart/minimal.html) lets you hide each toolbar and customize up/down and other theme colors. See [Getting started](docs/getting-started.md) for installation and external datafeed setup.
