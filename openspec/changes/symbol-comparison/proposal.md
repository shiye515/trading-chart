# Proposal

## Why

顶栏 Compare 目前不可用，用户无法在同一时间轴观察主品种与其他品种的相对走势。组件已有 Datafeed 搜索、解析、历史读取和实时订阅能力，可用现有行情源加入比较序列，无需访问外部行情服务。

## What Changes

- 启用 Compare 符号搜索；支持添加多个不同的比较品种，并在图例中显示彩色标识、名称、相对涨跌和移除入口。
- 将每个比较品种的价格变化归一化到其当前可见区间首个有效收盘价，绘制为与主图共享时间轴的折线；添加首个比较品种时自动切换到百分比价格轴。
- 比较序列随主品种周期、交易时段和行情源变化更新；主品种切换保留比较配置；移除或卸载时释放对应订阅。
- 将比较品种代码保存到布局；旧布局缺少该字段时按无比较品种加载。无可用 Datafeed 时 Compare 保持禁用。
- 扩展内置离线 synthetic Datafeed，提供独立、确定性的 ACME 与 ALT 示例走势，使 Playground 可在无外部行情服务时验收 Compare。
- Package：`@shiye515/trading-chart`；不改公开 API、manifest 或依赖，新增 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：启用 Compare 控件、比较序列、百分比轴联动、图例管理和布局持久化。

## Impact

影响 Compare 搜索入口、Datafeed 多序列生命周期、Canvas 绘制与定标、图例、布局序列化及相关测试和 README。比较数据只保存在当前图表状态，布局只持久化品种代码。

## Non-Goals

- 不对比较品种创建独立窗格或独立价格轴。
- 不支持没有可用 Datafeed 的静态 `data` 模式，不增加相关性、价差或回测分析。
