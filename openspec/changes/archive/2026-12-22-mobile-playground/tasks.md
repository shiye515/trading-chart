# Tasks

## 1. 移动调试入口

- [x] 1.1 在 `playground/` 新增独立移动调试 HTML 与 React 入口，复用现有 TradingChart；启动 Playground 开发服务器并确认移动路径可加载且桌面入口仍可加载。
- [x] 1.2 为移动页设置窄屏宽度、合适图表高度和图表外滚动内容；在 390 CSS 像素视口确认没有横向溢出且页面内容可纵向滚动。

## 2. 集成验证

- [x] 2.1 运行 `pnpm check` 并确认全量质量门通过。

## Workflow follow-up

- 变更实现并验证完成后，先归档 `mobile-playground`，再开始下一个 OpenSpec 变更。
