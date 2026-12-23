# Spec Delta

## MODIFIED Requirements

### Requirement: 磁吸与批量对象状态
绘图工具栏 SHALL 提供 Off、Weak Magnet 和 Strong Magnet。Off 保留指针价格；Weak SHALL 在最近可见 bar 的 OHLC 值距离不超过 8 CSS px 时，将创建或编辑的锚点吸附到像素距离最近的 OHLC 价格；Strong SHALL 忽略垂直距离并吸附到最近可见 bar 中像素距离最近的 OHLC 价格。整体移动绘图对象 SHALL 保留平移行为。Lock all、hide all 和 clear all SHALL 保留现有对象状态行为。每个 chart layout SHALL 保存当前 Magnet mode 并在加载时恢复；旧布局缺少该字段时 SHALL 使用 Off。加载的模式影响后续锚点创建与编辑，不修改已有绘图对象。

#### Scenario: OHLC 磁吸
- **WHEN** Weak Magnet 已启用，且锚点在可见 bar 的 high 8 CSS px 内被放置或编辑
- **THEN** 其价格锚定到 high；若容差内没有 OHLC 值，则保留指针价格

#### Scenario: Strong Magnet 忽略指针距离
- **WHEN** Strong Magnet 已启用，且锚点远离最近可见 bar 的 OHLC 价格被放置或编辑
- **THEN** 其价格锚定到最近可见 bar 中像素距离最近的 Open、High、Low 或 Close

#### Scenario: Magnet Off 保留自由放置
- **WHEN** Magnet Off 已启用，且锚点被放置或编辑
- **THEN** 其价格跟随指针且不进行 OHLC 吸附

#### Scenario: 批量控制
- **WHEN** 隐藏所有绘图对象，再显示全部并执行 clear all
- **THEN** 对象先被隐藏、随后恢复可见，最后从主图和 Object Tree 中移除

#### Scenario: 从已保存的布局恢复 Magnet mode
- **WHEN** 保存 Strong Magnet 布局、切换为 Off 后再加载该布局
- **THEN** 选择状态恢复为 Strong Magnet，后续创建或编辑的锚点使用 Strong Magnet 吸附

#### Scenario: 加载未保存 Magnet mode 的布局
- **WHEN** 加载省略 Magnet mode 字段的旧版布局
- **THEN** Magnet mode 为 Off，锚点跟随指针且不进行 OHLC 吸附

#### Scenario: 不同布局各自保存 Magnet mode
- **WHEN** 分别用 Weak Magnet 和 Strong Magnet 保存两个布局并依次加载
- **THEN** 每个布局恢复各自保存的模式

#### Scenario: 拒绝无效的已保存 Magnet mode
- **WHEN** 加载包含 Off、Weak Magnet、Strong Magnet 以外值的布局
- **THEN** 布局被拒绝，当前图表状态保持不变
