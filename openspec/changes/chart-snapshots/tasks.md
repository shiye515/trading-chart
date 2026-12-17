# Tasks

## 1. PNG snapshot primitives

- [x] 1.1 新建 `src/components/TradingChart/snapshot.ts`：将当前 main/overlay canvas 按原始物理像素尺寸合成并异步导出 `image/png` Blob；新建 `snapshot.test.ts` 覆盖图层顺序、尺寸、Blob MIME 与转换失败，运行 `pnpm test snapshot.test.ts`。
- [x] 1.2 在 `snapshot.ts` 添加 Blob 下载与 PNG 剪贴板复制 helpers；覆盖对象 URL 清理、Clipboard API 不支持/拒绝写入，扩展 `snapshot.test.ts` 并运行 `pnpm test snapshot.test.ts`。

## 2. Snapshot menu and chart integration

- [x] 2.1 新建 `src/components/TradingChart/ui/SnapshotMenu.tsx`：复用 `Menu` 提供 Download image、Copy image；clipboard 不支持时禁用 Copy 并给出可访问提示。扩展 `MenuItem` 的 disabled hint、更新 `Menu.test.tsx`，新建 `SnapshotMenu.test.tsx` 覆盖菜单角色、键盘关闭、可用状态和 action 回调，运行 `pnpm test Menu.test.tsx SnapshotMenu.test.tsx`。
- [x] 2.2 更新 `TopToolbar.tsx` 与 `TradingChart.tsx`：根据 Canvas 能力启用 Snapshot，接入两层画布的 PNG 下载/复制和失败状态；用 `TradingChart.test.tsx` 覆盖 action、错误与图表状态不变，运行 `pnpm test TradingChart.test.tsx`。
- [x] 2.3 在 `styles.ts` 添加快照状态提示样式，并在 `styles.test.ts` 验证；同时运行 `pnpm test styles.test.ts`。

## 3. Playground and documentation

- [x] 3.1 在 `playground/main.tsx` 保留离线快照示例；在 `README.md` 说明下载/复制、Canvas 图像范围与剪贴板支持；新增 `.changeset/chart-snapshots.md` minor changeset，运行 `pnpm format:check`。
  - Playground 默认使用离线 synthetic feed；README 说明 PNG 仅包含两层 Canvas，Copy image 受浏览器剪贴板能力限制。
- [x] 3.2 在本地 Playground 手动验证 Snapshot 菜单、PNG 下载与受支持环境中的复制；记录 1920×884 视口、截图路径及 HTML 图例/事件标记不在输出图像中的结果。
  - p1 在 1920×884 视口显示 Download image 与 Copy image；两层 Canvas 均为 1864×803。下载成功，文件 `/Users/shiye/work/trading-chart/openspec/changes/chart-snapshots/snapshot-download-1920x884.png` 为有效 PNG（140,535 bytes，1864×803）；复制返回 `Image copied to clipboard.`。输出尺寸与画布一致，HTML 图例/事件标记不在 PNG 中。
  - 菜单截图：`snapshot-menu-1920x884.png`。浏览器验收页已保留给用户。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate chart-snapshots --strict` 与 `openspec validate --specs`，并将实际结果记录在本文件。
  - `pnpm check` 通过（564 个 unit tests、10 个 package tests，lint/typecheck/build/package lint 均通过）；`openspec validate chart-snapshots --strict` 通过，`openspec validate --specs` 3/3 通过。
