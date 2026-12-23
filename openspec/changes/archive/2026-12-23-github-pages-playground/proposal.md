# Proposal

## Why

本地 Playground 只能通过 Vite 开发服务器访问，贡献者和使用者没有稳定的在线方式试用图表。把现有桌面与移动调试入口部署到 GitHub Pages，提供可直接打开的 online demo。

## What Changes

- 配置 Vite 为 GitHub Pages 项目子路径构建桌面 `index.html` 和移动 `mobile.html` 两个入口。
- 添加 GitHub Actions workflow，在 `main` 更新或手动触发时构建 Playground 并发布 Pages artifact。
- 修正移动 Playground 返回桌面入口的相对链接，并在 Development 文档添加 online demo 地址。

## Capabilities

### New Capabilities

无（`.openspec.yaml` 声明 `skip_specs: true`；只增加开发部署流程，不改变组件运行时产品行为）。

### Modified Capabilities

无。

## Impact

影响 `vite.playground.config.ts`、`playground/mobile.html`、`.github/workflows/` 和 `docs/development.md`。不改变 `@shiye515/trading-chart` 公开 API、发布 manifest 或依赖，不需要 changeset。

## Non-Goals

不部署 npm 包、不创建自定义域名、不替换现有本地 Playground 命令，也不把 Playground 纳入生产库构建。
