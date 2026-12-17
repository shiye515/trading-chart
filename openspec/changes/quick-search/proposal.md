# Proposal

## Why

顶栏 Quick search 目前不可用；现有 Symbol search 只查找行情品种，无法快速找到图表里的绘图工具、设置和操作。启用本地命令面板，让用户无需离开图表即可搜索并执行已实现的功能。

## What Changes

- 启用 Quick search 按钮，并支持在图表激活时用 Ctrl+K（Windows/Linux）或 ⌘+K（macOS）打开。
- 提供 Drawings、UI settings、Functions 三类本地结果，随输入即时过滤；选择结果后复用对应图表操作或设置入口。
- 仅列出当前已实现的命令；Symbol search 仍单独调用 Datafeed，Quick search 不搜索行情数据、不发网络请求。
- Package：`@shiye515/trading-chart`；无公开 API、manifest 或依赖变化；新增 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：启用 Quick search 命令面板与键盘入口，移除 Quick search 的不可用状态。

## Impact

影响顶栏、快捷键处理、QuickSearchDialog、图表现有绘图/对话框操作路由、无障碍菜单与输入、测试、Playground、README 和 `.changeset/`。

## Non-Goals

不搜索品种/行情数据、任意页面文本或未实现的工具；不提供用户自定义命令 API、命令历史持久化或远程搜索服务。
