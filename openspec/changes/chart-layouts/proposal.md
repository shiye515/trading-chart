# Proposal

## Why

目前顶栏的 Save chart layout 与 Chart layouts 控件仍不可用；用户切换品种、周期、样式、价格轴、指标和绘图后，重新打开页面必须重新配置。路线图已完成图表核心与标记能力，下一步实现单图布局的显式保存和恢复。

## What Changes

- 启用保存布局对话框与布局管理器，支持列出、加载、覆盖和删除命名布局。
- 保存可复现图表配置的版本化 JSON：品种、周期、样式、主题、价格轴、显示时区、session 模式、状态行选项、指标和绘图；不保存行情数据、Datafeed 函数或可见时间范围。加载后从可用历史恢复默认最新视野。
- 提供默认浏览器 `localStorage` 存储，并允许 `TradingChart` 传入异步 `LayoutStorage` 适配器以接入宿主存储；传入 `null` 可禁用保存/加载，SSR 不访问浏览器存储。
- 包根新增布局存储相关类型和可选 `layoutStorage` 属性。Package：`@shiye515/trading-chart`；不改发布 manifest、不加依赖，增加 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：保存、管理和恢复单图布局及存储错误处理。
- `packaging/npm-package`：在 ESM 与 CommonJS 声明入口导出布局存储类型。

## Impact

影响 `TradingChart` props 与 toolbar、布局对话框、版本化序列化、本地存储适配器、指标/绘图/价格轴状态、包根类型、Playground、README、测试和 `.changeset/`。

## Non-Goals

不实现服务器端存储、用户认证、自动保存、多图表网格、指标/绘图模板、快照图片或可见时间范围恢复；宿主可自行提供 `LayoutStorage` 远程适配器。
