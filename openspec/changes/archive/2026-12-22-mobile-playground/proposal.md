# Proposal

## Why

现有开发 Playground 只有一个桌面优先入口，调试移动端时需要反复手工缩放浏览器，难以稳定复现窄屏布局和触控操作。增加独立的移动调试入口，让开发者能直接在真实手机或设备模拟器中检查图表行为。

## What Changes

- 新增独立的移动调试 Playground 路径，使用适合窄屏的页面布局并挂载现有 TradingChart。
- 支持该页面在手机视口下纵向浏览，同时让图表保持可用的视口高度与宽度。
- 保留桌面 Playground 入口和当前调试能力；不改变发布包内容。

## Capabilities

### New Capabilities
- `playground/mobile-debug`: 为开发者提供可通过独立路径访问的移动端图表调试页面。

### Modified Capabilities
- 无。

## Impact

影响 `playground/` 页面、Vite Playground 路由/入口配置及相关验证；不改变 `@shiye515/trading-chart` 的公开 API、发布 manifest 或依赖，不需要 changeset。

## Non-Goals

不实现新的图表触控手势或移动图表组件，不改写桌面 Playground，不提供原生 iOS/Android 应用，也不发布新的生产页面。
