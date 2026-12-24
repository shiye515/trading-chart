# Proposal

## Why

README 的目录没有直接链接到已部署的在线 demo，用户需要先进入 Development 文档才能找到体验入口。把桌面和移动 demo 链接放进 README 目录，让读者可以从项目首页直接试用。

## What Changes

- 在 README 的 Documentation 目录中增加 GitHub Pages 桌面 demo 和移动调试页链接。
- 不改任何指南、API、发布 manifest、依赖或运行时代码。

## Capabilities

### New Capabilities

无（`.openspec.yaml` 声明 `skip_specs: true`；仅补充文档导航）。

### Modified Capabilities

无。

## Impact

只修改根目录 `README.md`。不改变 `@shiye515/trading-chart` 的公开 API 或发布包行为，不需要 changeset。

## Non-Goals

不改 demo 部署、不改文档分类，也不更改在线页面内容。
