# Tasks

## 1. 分主题迁移现有文档

- [x] 1.1 新建 `docs/getting-started.md`、`docs/multi-chart.md` 和 `docs/chart-api.md`，迁入 README 的安装、基本用法、多图表网格、组件属性与事件；核对原有各章节标题和示例均有唯一归属。
- [x] 1.2 新建 `docs/datafeeds.md` 与 `docs/chart-configuration.md`，迁入 Datafeed/Compare、时区/session/marks、图表样式和价格轴说明；核对接口名与 `src/index.ts`、实现和现有 README 相符。
- [x] 1.3 新建 `docs/indicators.md`，迁入指标目录、默认参数、计算说明、自定义定义和指标模板；核对内置指标列表与公开类型一致。
- [x] 1.4 新建 `docs/drawing-tools.md` 和 `docs/measurement-tools.md`，迁入绘图、注释、测量/预测工具说明；核对所有现有工具与 Quick Search 名称不丢失。
- [x] 1.5 新建 `docs/layouts-and-export.md`、`docs/interactions.md` 和 `docs/development.md`，迁入布局、截图/CSV、键鼠/触屏交互、对话框、Quick Search、开发和许可说明。

## 2. 重写 README 导航

- [x] 2.1 将 `README.md` 缩减为项目简介、按主题链接到 `docs/` 的目录和一个使用内置数据的最简 React 调用示例；检查每个目录项均指向存在的文档。

## 3. 文档与项目验证

- [x] 3.1 验证 README 原有功能章节标题在 `docs/` 中均有对应主题（README 主标题保留在根目录）；检查所有本地 Markdown 链接目标存在，并运行 `pnpm exec openspec validate "docs-reorganization" --strict`。
- [x] 3.2 运行 `pnpm check` 和 `git diff --check`，确认完整质量门与补丁检查通过。

## Workflow follow-up

- 所有文档任务完成并验证后，归档 `docs-reorganization`。
