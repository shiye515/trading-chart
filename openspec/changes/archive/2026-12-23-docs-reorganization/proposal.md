# Proposal

## Why

README 已累积大量 API、行情、指标和绘图说明，单页过长，用户难以按主题查找。将完整参考文档拆到 `docs/`，使入口页简洁并提供清晰的主题导航。

## What Changes

- 按入门、Chart API、多图表、Datafeed、图表配置、指标、绘图、测量工具、交互、持久化/导出和开发主题拆分现有 README 内容。
- 重写 README，仅保留简短说明、文档目录和一个无需额外状态的最简 React 调用示例。
- 修复拆分后文档之间的相对链接和返回 README 的导航链接；保留所有现有功能说明，不加入本项目未支持的功能。

## Capabilities

### New Capabilities

无（本 change 在 `.openspec.yaml` 中声明 `skip_specs: true`；仅重组文档，不改变产品行为）。

### Modified Capabilities

无。

## Impact

影响根目录 `README.md` 和新增的 `docs/*.md` 文档；不改公开 API、发布 manifest、依赖或运行时代码，不需要 changeset。

## Non-Goals

不创建文档网站、不改 API 或产品行为、不复制 TradingView 文案，也不扩写缺少实现依据的功能说明。
