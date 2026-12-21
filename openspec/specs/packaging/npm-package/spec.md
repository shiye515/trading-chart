# packaging/npm-package Specification

## Purpose
Defines the contract consumers rely on when they install the published npm
package: how it is imported, how its type declarations resolve, what the
tarball contains, and how it treats React.

## Requirements

### Requirement: Dual module formats
The package root SHALL be importable both as an ES module and as a CommonJS module, and both entry points SHALL expose the same named exports.

#### Scenario: ES module import
- **WHEN** a consumer in a Node ES module context imports the package by name
- **THEN** the import resolves to an ES module file and every public named export is available

#### Scenario: CommonJS require
- **WHEN** a consumer in a Node CommonJS context requires the package by name
- **THEN** the require resolves to a CommonJS file and the same named exports are available

#### Scenario: Both entry points behave identically
- **WHEN** the `Hello` component is server-rendered through each entry point
- **THEN** the resulting markup is identical

### Requirement: Type declarations resolve in every consumer resolution mode
The package MUST ship type declarations that resolve under Node10, Node16 from CommonJS, Node16 from ES module, and bundler module resolution, and CommonJS consumers MUST receive CommonJS-format declarations.

#### Scenario: Package types check
- **WHEN** the packed tarball is analysed with a package types checker
- **THEN** every resolution mode is reported as valid, with no problems

#### Scenario: Consumers typecheck with strict declaration checking
- **WHEN** a consumer project with `skipLibCheck` disabled imports the package under Node10 resolution (TypeScript 5.9, the last line that still offers it), NodeNext resolution, bundler resolution, or Node16 resolution from an ES module
- **THEN** type checking passes with no errors raised from inside the package's declarations

#### Scenario: CommonJS consumers typecheck
- **WHEN** a CommonJS consumer imports the package under Node16 or NodeNext resolution with `skipLibCheck` enabled, the default the TypeScript documentation recommends
- **THEN** type checking passes with no errors raised from inside the package's declarations

### Requirement: The tarball contains only distributable files
The published tarball SHALL contain the build output, the package manifest, the license, and the readme, plus a changelog once one exists, and nothing else.

#### Scenario: Tarball contents
- **WHEN** the package is packed
- **THEN** the tarball lists only build output, `package.json`, `LICENSE`, and `README.md`, with no source, test, or configuration files

### Requirement: React is a peer dependency
The package MUST declare `react` as a peer dependency with the range `^18.0.0 || ^19.0.0`, MUST NOT include React code in its build output, and MUST declare that it has no side effects.

#### Scenario: React stays external
- **WHEN** the build output is inspected
- **THEN** React is referenced only through imports or requires of `react` packages and no React code is included

#### Scenario: Manifest declares the peer range
- **WHEN** the package manifest is read
- **THEN** `react` appears in `peerDependencies` with the range `^18.0.0 || ^19.0.0`, does not appear in `dependencies`, and `sideEffects` is `false`

### Requirement: Public scoped publishing
The package MUST be configured to publish with public access.

#### Scenario: Manifest publish settings
- **WHEN** the package manifest is read
- **THEN** publish access is set to `public`

### Requirement: Indicator template storage exports
包根 SHALL 通过 ESM 与 CommonJS 入口导出 `IndicatorTemplateStorage`、`IndicatorTemplateRecord`、`IndicatorTemplateSummary`、`IndicatorTemplateEntry` 类型及 `createLocalStorageIndicatorTemplateStorage` 工厂函数。

#### Scenario: 两种模块格式均可使用模板存储 API
- **WHEN** 消费者从包根以 ESM import 或 CommonJS require 引用模板存储 API
- **THEN** 工厂函数可调用，类型声明可用于实现自定义模板存储适配器

### Requirement: Public TradingChart symbol callback type
The package root's ESM and CommonJS type declarations SHALL expose optional `TradingChartProps.onSymbolChange` with a string symbol argument.

#### Scenario: Typecheck a symbol change callback
- **WHEN** a package consumer supplies `onSymbolChange={(symbol) => ...}` to `TradingChart`
- **THEN** the callback parameter is inferred as `string` in both ESM and CommonJS consumer modes

### Requirement: Public ChartStyle Renko type
The package root's ESM and CommonJS type declarations SHALL expose `ChartStyle` with the `renko` literal.

#### Scenario: Typecheck Renko in both module modes
- **WHEN** a package consumer assigns `chartStyle: 'renko'` to `TradingChartProps`
- **THEN** the value typechecks through both ESM and CommonJS declarations

### Requirement: Public Kagi chart style and reversal option
包根的 ESM 与 CommonJS 声明 SHALL 在 `ChartStyle` 中包含 `'kagi'`，并将 `TradingChartProps.kagiReversalPercent` 暴露为可选 number。

#### Scenario: 两种模块模式下类型检查 Kagi
- **WHEN** 包使用者将 `chartStyle: 'kagi'` 和可选的 `kagiReversalPercent` 传给 `TradingChart`
- **THEN** 两个属性均通过 ESM 与 CommonJS 声明的类型检查

### Requirement: Public Point & Figure style and configuration options
包根的 ESM 与 CommonJS 声明 SHALL 在 `ChartStyle` 中包含 `'pointAndFigure'`，并将 `TradingChartProps.pointAndFigureBoxSizePercent` 与 `pointAndFigureReversalBoxes` 暴露为可选 number。

#### Scenario: 两种模块模式下类型检查 Point & Figure
- **WHEN** 包使用者将 `chartStyle: 'pointAndFigure'` 与 box-size/reversal 参数传给 `TradingChart`
- **THEN** 样式值和两个参数均通过 ESM 与 CommonJS 声明的类型检查

### Requirement: Public Range style and size option
包根的 ESM 与 CommonJS 声明 SHALL 在 `ChartStyle` 中包含 `'range'`，并将 `TradingChartProps.rangeBarSizePercent` 暴露为可选 number。

#### Scenario: 两种模块模式下类型检查 Range
- **WHEN** 包使用者将 `chartStyle: 'range'` 和可选 `rangeBarSizePercent` 传给 `TradingChart`
- **THEN** 样式值和 range-size 属性均通过 ESM 与 CommonJS 声明的类型检查

### Requirement: Public visible time range types
The package root's ESM and CommonJS declarations SHALL export `TimeRange` and expose `TradingChartProps.visibleTimeRange` and `onVisibleTimeRangeChange` using that type.

#### Scenario: Typecheck visible range props in both module modes
- **WHEN** a package consumer supplies a UTC `TimeRange` and a range-change callback to `TradingChart`
- **THEN** both props typecheck through ESM and CommonJS declarations

### Requirement: Public crosshair move event type
The package root's ESM and CommonJS declarations SHALL export `CrosshairMoveEvent` and expose optional `TradingChartProps.onCrosshairMove` with a nullable event argument.

#### Scenario: Typecheck crosshair callback in both module modes
- **WHEN** a package consumer supplies `onCrosshairMove` and reads its time, bar and nullable price
- **THEN** the callback and event type typecheck through ESM and CommonJS declarations

### Requirement: Public bar click event type
The package root's ESM and CommonJS declarations SHALL export `BarClickEvent` and expose optional `TradingChartProps.onBarClick` using that type.

#### Scenario: Typecheck bar click callback in both module modes
- **WHEN** a package consumer supplies `onBarClick` and reads its time, bar and nullable price
- **THEN** the callback and event type typecheck through ESM and CommonJS declarations

### Requirement: Public watermark option
The package root's ESM and CommonJS declarations SHALL expose optional `TradingChartProps.watermark` as a string.

#### Scenario: Typecheck the watermark prop in both module modes
- **WHEN** a package consumer supplies a string `watermark` to `TradingChart`
- **THEN** the prop typechecks through ESM and CommonJS declarations

### Requirement: Public price precision option
The package root's ESM and CommonJS declarations SHALL expose optional `TradingChartProps.pricePrecision` as a number.

#### Scenario: Typecheck configured price precision in both module modes
- **WHEN** a package consumer supplies an integer `pricePrecision` to `TradingChart`
- **THEN** the prop typechecks through ESM and CommonJS declarations

### Requirement: Public default visible bars option
The package root's ESM and CommonJS declarations SHALL expose optional `TradingChartProps.defaultVisibleBars` as a number. Supported integer values are 1 through 6,000; the default is 650.

#### Scenario: Typecheck defaultVisibleBars in both module modes
- **WHEN** a package consumer supplies `defaultVisibleBars` to `TradingChart`
- **THEN** the prop typechecks through ESM and CommonJS declarations

### Requirement: Public crosshair appearance options
The package root's ESM and CommonJS declarations SHALL expose optional `TradingChartProps.crosshairColor` as a string and `TradingChartProps.crosshairLineStyle` as `'solid' | 'dashed' | 'dotted'`.

#### Scenario: Typecheck crosshair appearance options in both module modes
- **WHEN** a package consumer supplies `crosshairColor` or a supported `crosshairLineStyle`
- **THEN** both props typecheck through ESM and CommonJS declarations

### Requirement: Public Datafeed stream status type
The package root's ESM and CommonJS declarations SHALL export `DatafeedStreamStatus` as `'connected' | 'disconnected'` and expose the optional fourth `onStatus` callback on `Datafeed.subscribeBars`.

#### Scenario: Typecheck stream status callback in both module modes
- **WHEN** a package consumer supplies an `onStatus` callback and handles both status values
- **THEN** the callback and `DatafeedStreamStatus` typecheck through ESM and CommonJS declarations

### Requirement: Public price-alert callback event type
The package root's ESM and CommonJS declarations SHALL export `PriceAlertEvent` and expose optional `TradingChartProps.onPriceAlert` using that event type.

#### Scenario: Typecheck price-alert callback in both module modes
- **WHEN** a package consumer supplies `onPriceAlert` and reads its alert id, symbol, threshold, direction, UTC time and raw bar
- **THEN** the callback and event type typecheck through ESM and CommonJS declarations
