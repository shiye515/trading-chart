# Tasks

## 1. 定义模型与算法

- [x] 1.1 在 `src/components/TradingChart/indicators/types.ts` 定义定义项、输入、绘图与实例配置类型，在 `registry.ts` 校验 id、参数和 plots；增加测试覆盖默认项、自定义项、重复 id 与无效定义，运行 `pnpm test indicators/registry`。
- [x] 1.2 在 `indicators/builtins.ts` 实现 SMA、EMA、RSI、MACD、Bollinger Bands；新增 `builtins.test.ts` 覆盖默认值、手算数据、预热、平坦/单边数据、空输入、分钟修订和不变输入，运行 `pnpm test builtins`。
- [x] 1.3 在 `indicators/calculate.ts` 实现定义计算的输入验证、时间对齐、错误隔离与空值处理；新增测试确认一个定义失败不阻止其他定义，运行 `pnpm test indicators`。

## 2. 绘图与窗格

- [x] 2.1 在 `renderer.ts` 接入主图 SMA、EMA、Bollinger 叠加和 auto range；renderer tests 验证主题、样式、左/倒置/特殊价格轴下坐标一致且裁剪不越界，运行 `pnpm test renderer`。
- [x] 2.2 实现副图布局和 `indicatorRenderer.ts`，以独立纵轴绘制 RSI、MACD 线/直方图并与主图共享 x；测试无副图、单窗格、多窗格最小高度、缩放、倒置和删除后布局恢复，运行 `pnpm test indicatorRenderer`。
- [x] 2.3 在 `TradingChart.tsx` 将所有窗格和十字光标连到同一横向视窗；图表测试验证跨窗格指针对齐、周期/datafeed 更新重算、Heikin Ashi 不改变输入、前取和同分钟修订，运行 `pnpm test TradingChart`。

## 3. 交互与图例

- [x] 3.1 将 `IndicatorPickerDialog.tsx` 从空状态改为注册表搜索及添加；测试自定义/内置搜索、键盘、不可用计算定义、重复实例和空结果，运行 `pnpm test IndicatorPickerDialog`。
- [x] 3.2 新建 `ui/IndicatorLegend.tsx`，显示选中 K 线数值并提供参数编辑、移除；测试光标/最新值回退、预热空值、单实例编辑和删除副图，运行 `pnpm test IndicatorLegend`。
- [x] 3.3 在 `TradingChart.tsx` 和 indicators dialogs 接入实例管理、controlled/default 选项及设置互斥；测试父组件受控、非受控持久、多个副图和状态切换，运行 `pnpm test TradingChart IndicatorPickerDialog IndicatorLegend`。

## 4. 包接口、文档与验收

- [x] 4.1 从 `src/components/TradingChart/index.ts` 和 `src/index.ts` 导出 API 类型与可用的默认定义；在 `src/index.test.ts` 与 `tests/package/index.test.ts` 验证 ESM/CJS 入口和渲染一致，运行 `pnpm build && pnpm test:package`。
- [x] 4.2 更新 `README.md` 说明内置/自定义定义、参数、pane、controlled 用法和算法边界，并新增 `.changeset/indicators.md`；运行 `pnpm format:check`。
- [x] 4.3 在 Playground 对比五种计算结果、主题、价格模式、多窗格、设置/删除和实时修订，记录固定输入结果与浏览器差异。
  - 2026-12-15，1920×884 实测：同一图表依次加入 SMA、EMA、Bollinger Bands、RSI、MACD；显示 3 个叠加序列和 2 个副图。实测收盘附近图例为 SMA 307.09、EMA 305.53、BB 上/中/下 312.94/301.82/290.70、RSI 50.40、MACD/Signal/Histogram 1.64/1.35/0.2883。将 RSI 长度从 14 改为 20 后数值改变；Heikin Ashi、暗色和 log 轴均保留全部指标，移除 MACD 后剩 4 行。文档和截图前最后采样值因合成 feed 持续运行而略变。
  - 连续观察 15 秒，合成 feed 成交量从 849 增至 868，而聚合收盘未修订时五个指标值保持不变；同分钟收盘修订触发重算已由单测验证。页面固定视口无溢出，控制台异常为 0。首屏参考 [截图](</var/folders/2j/gccg08w536l58ypvdpxq5ff00000gn/T/ego-browser-shot-269848.png>)，五项指标与对数/暗色视口 [截图](</var/folders/2j/gccg08w536l58ypvdpxq5ff00000gn/T/ego-browser-shot-139400.png>)。
- [x] 4.4 运行 `openspec validate indicators --strict` 与 `pnpm check`，确认全部测试、包类型和导出通过。
