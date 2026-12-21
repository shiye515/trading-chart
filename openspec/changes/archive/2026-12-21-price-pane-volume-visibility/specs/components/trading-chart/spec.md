# Spec Delta

## MODIFIED Requirements

### Requirement: 图表设置
设置对话框 SHALL 有 `Symbol`、`Status line`、`Scales`、`Appearance` 四个标签页，支持方向键切换并正确标识当前页。Symbol 页 SHALL 显示当前品种元数据；Status line 页 SHALL 独立控制图例中的价格、成交量字段显隐，以及主图价格窗格的成交量 bars 显隐；主图成交量 bars 默认显示。Scales 页 SHALL 反映并修改现有价格轴模式、自动、倒置和轴侧状态；Appearance 页 SHALL 选择 light 或 dark 主题。关闭后本图表内这些设置 SHALL 保留。

#### Scenario: 切换标签与更改状态行
- **WHEN** 在 Status line 关闭图例成交量，再切到另一个标签
- **THEN** 图例隐藏成交量行且该设置保留

#### Scenario: 设置与工具栏同步
- **WHEN** 在 Scales 页选择倒置或在 Appearance 页选 dark
- **THEN** 价格轴菜单或底栏状态同步，图表按 dark 主题重绘且视野不变

#### Scenario: 独立隐藏主图成交量
- **WHEN** 在 Status line 关闭主图价格窗格的成交量 bars
- **THEN** 主图不再绘制 volume histogram，但图例成交量设置和独立 Volume indicator pane 不变

#### Scenario: 恢复主图成交量
- **WHEN** 在 Status line 重新打开主图成交量 bars
- **THEN** 主图恢复半透明成交量柱且不改变图表数据或视野

## ADDED Requirements

### Requirement: Persist price-pane volume visibility in chart layouts
The main price-pane volume overlay visibility SHALL be included in saved chart layouts. Layouts that omit the visibility field SHALL load with the overlay enabled for backward compatibility.

#### Scenario: Save and restore hidden price-pane volume
- **WHEN** the user hides main price-pane volume bars and saves a layout, then loads that layout
- **THEN** the main price-pane volume bars remain hidden and the legend Volume preference is restored independently

#### Scenario: Load a layout without the visibility field
- **WHEN** the user loads a chart layout saved before price-pane volume visibility was supported
- **THEN** main price-pane volume bars are shown by default
