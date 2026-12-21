# Tasks

## 1. 行情契约与离线来源

- [x] 1.1 在 `src/components/TradingChart/datafeed.ts` 定义六方法、元数据和历史类型，补齐英文 API 注释，运行 `pnpm typecheck` 验证。
- [x] 1.2 实现 `createSyntheticDatafeed()`，在同目录 `syntheticDatafeed.test.ts` 用假时钟验证搜索、未知品种、历史边界与重叠一致性、同分钟更新、跨分钟追加、独立退订和计时器释放。
- [x] 1.3 更新 `src/components/TradingChart/index.ts`、`src/index.ts` 与 `tests/package/index.test.ts`，运行 `pnpm build` 和 `pnpm test:package` 验证双入口及公开类型。

## 2. 分钟聚合与异步会话

- [x] 2.1 在 `src/components/TradingChart/` 实现聚合并增加 `aggregation.test.ts`，覆盖全部 16 个周期、UTC 闰月与周界、缺口、跨页合桶、尾分钟量价修订和输入不可变性。
- [x] 2.2 实现客户端初始化、解析、分钟分页和按需前取，用 `pnpm test` 验证默认视野、范围目标、请求去重、无进展停止、错误与空页、无效历史及分页上限。
- [x] 2.3 实现独立订阅和失效清理，用 `pnpm test` 验证首屏与实时交错、过期结果、旧快照、快速切换与往返、共享实例、StrictMode 和卸载。

## 3. 图表接入与使用说明

- [x] 3.1 在 `TradingChart.tsx` 接入 `datafeed` 与元数据，在 `TradingChart.test.tsx` 或同目录专项测试验证来源优先级、无属性演示、服务端渲染、显式覆盖、失败空图和受控周期。
- [x] 3.2 在 `TradingChart.tsx` 区分数据集切换与同源更新，运行 `pnpm test` 验证范围高亮、视野回退、左端前取、历史锚点、右端跟随、样式与价格轴联动及纯展示变更不重订阅。
- [x] 3.3 在 `README.md` 用英文说明六方法、稳定实例示例、UTC 毫秒与分页、兼容路径和限制，逐项核对公开声明，并在 `.changeset/` 添加 `@shiye515/trading-chart` 的 minor changeset。

## 4. 整体验证

- [x] 4.1 运行 `openspec validate datafeed-api --strict` 和 `pnpm check`，确认规格校验与完整质量门禁通过。
