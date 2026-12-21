# Tasks

## 1. Template storage

- [x] 1.1 新建 `src/components/TradingChart/indicatorTemplates.ts`，实现模板 record 校验、版本化 localStorage adapter、可替换 `IndicatorTemplateStorage` 适配器与重名校验；新建 `indicatorTemplates.test.ts` 覆盖 round trip、坏 JSON、重复名称、删除和存储错误，运行 `pnpm test indicatorTemplates.test.ts`。

## 2. Template manager dialog

- [x] 2.1 新建 `src/components/TradingChart/ui/IndicatorTemplatesDialog.tsx`，实现空状态、保存当前配置、应用、重命名、删除和错误提示；更新/新建 `IndicatorTemplatesDialog.test.tsx` 覆盖这些操作与可访问名称，运行 `pnpm test IndicatorTemplatesDialog.test.tsx`。

## 3. Chart integration

- [x] 3.1 在 `TradingChart.tsx` 增加 `indicatorTemplateStorage` 解析、模板配置转换和新实例 id 生成；应用时复用现有 normalize/controlled update 路径，未知定义不清空当前配置。
- [x] 3.2 在 `TopToolbar.tsx` 将 Indicator templates 按存储可用性启用并打开 manager；更新 `TopToolbar.test.tsx`、`TradingChart.test.tsx` 覆盖存储有无、模板应用、controlled 指标回调和当前实例隔离，运行对应测试。

## 4. Public API and docs

- [x] 4.1 更新 `TradingChartProps`、组件/root barrel exports 与 package tests，导出模板存储 types/factory；在 `playground/main.tsx` 为模板功能注入内存 adapter，更新 `README.md` 使用说明并新增 `.changeset/indicator-templates.md` minor changeset，运行 package tests 和 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地 Playground 添加 SMA/RSI，保存、重命名、应用并删除模板；检查应用后实例 id 独立、指标图例/副图更新、布局保存仍只记录活动指标；截图存入本 change 并记录结果。
  - 使用 `http://localhost:5174/` 的 24x7 synthetic feed 和内存 layout/template adapters。添加 SMA/RSI，保存为 `Momentum combo` 并重命名为 `Swing trend`；移除 RSI 后应用模板，SMA 与 RSI 均恢复。保存 `Template QA view` 布局，再移除 RSI 并加载布局，两个活动指标恢复且模板仍在独立列表；删除模板不影响活动指标。模板 localStorage key 检查为 `null`，刷新后 Playground 回到默认状态。截图：`indicator-templates-playground.png`。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate indicator-templates --strict`；将两个 delta 同步至 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，并将结果记录在本文件。
  - `pnpm check` 通过：lint 0 warning/error，格式/typecheck/build 通过，68 个测试文件、668 个单测和 10 个 package tests 通过，publint/attw 无阻断问题（publint 建议补 `engines.node`）。`openspec validate indicator-templates --strict` 有效；主规范验证 3/3 通过，另有两条非阻断长文本提示；`git diff --check` 通过。GitHub Actions 尚未首次运行，须在首次 push 后确认。
