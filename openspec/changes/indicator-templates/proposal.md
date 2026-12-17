# Proposal

## Why

图表已经支持添加、修改和移除指标实例，但顶部 Indicator templates 按钮仍不可用。用户需要在不同图表间重复配置相同的指标组合；可复用的命名模板能让现有指标框架更完整地服务于分析工作流。

## What Changes

- 启用 Indicator templates 管理器，支持将当前指标配置保存为命名模板、应用模板、重命名和删除。
- 模板只保存指标定义 id 与输入值，不保存实例 id 或计算结果；应用时为每个实例生成新 id，并按当前已注册定义重新校验参数。当前未注册的定义不应用，且向用户说明。
- 新增可选 `indicatorTemplateStorage` 适配器及导出类型/本地存储工厂。省略时使用浏览器 localStorage，传入 `null` 时禁用模板，外部适配器可接管持久化。
- 存储使用独立版本化 key；损坏数据显示可访问错误状态，不影响图表和当前指标。
- Package `@shiye515/trading-chart`：新增可选 API 与导出，不改现有 API 行为、manifest 或依赖；新增 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：启用指标模板入口、管理和应用行为。
- `packaging/npm-package`：导出指标模板存储类型和 localStorage 工厂。

## Impact

影响顶栏、指标配置状态、对话框、版本化模板存储、Playground、测试和 README。布局仍独立保存当前活动指标配置；模板库只保存用户可复用的指标设置。

## Non-Goals

- 不提供预设的分析策略或远端模板市场。
- 不保存指标计算结果、图表行情或多个图表的布局状态。
- 不自动安装模板中当前未注册的自定义指标定义。
