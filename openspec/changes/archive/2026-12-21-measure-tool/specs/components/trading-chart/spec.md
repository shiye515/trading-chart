# Spec Delta

## MODIFIED Requirements

### Requirement: 后续阶段才可用的控件
指标模板、保存、布局管理、快速搜索、快照、斐波那契、形态、预测测量、标注、图标和放大 SHALL 继续为不可用控件。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用；其他情况下 SHALL 不可用并提供提示。Measure SHALL 在静态数据与 Datafeed 图表中均可用，并以激活状态标识当前测量模式。Timezone 与 Session 入口在有可选择时区/有效 session 时 SHALL 可用；缺少有效 session 时 Session 入口显示 All hours 且不可用。光标选择、趋势/水平线/射线/矩形绘图、磁吸、保持绘图模式、锁定、隐藏、清除和对象树 SHALL 按本变更绘图规则可用。撤销和重做 SHALL 在未实现历史记录时保持不可用。

#### Scenario: 不可用控件
- **WHEN** 点击上述不可用按钮
- **THEN** 图表状态不变，图表样式按钮仍可打开菜单

#### Scenario: 不可用切换控件显示激活态
- **WHEN** 某个切换控件在激活状态下不可用
- **THEN** 该控件同时具有 `aria-disabled="true"` 和 `aria-pressed="true"`，点击后状态不变

#### Scenario: 自动缩放初始激活
- **WHEN** 默认渲染图表
- **THEN** 自动缩放按钮可用且具有 `aria-pressed="true"`

#### Scenario: 尚未实现的控件
- **WHEN** 点击保存或任一尚未接入的工具
- **THEN** 图表状态不变，控件带不可用提示

#### Scenario: 指标选择器空状态
- **WHEN** 搜索没有匹配的已注册指标定义
- **THEN** 显示无可用指标的提示，不添加指标且图表保持不变

#### Scenario: 对象树空状态
- **WHEN** 打开对象树且图表没有绘图对象
- **THEN** 面板显示空状态，图表保持不变

#### Scenario: 清除控件空状态
- **WHEN** 图表没有任何绘图对象
- **THEN** 清除全部绘图按钮不可用；光标、绘图、磁吸、锁定、隐藏及对象树按钮可用

## ADDED Requirements

### Requirement: Measure 测量尺
Measure SHALL 在价格绘图区响应鼠标或触摸拖动，以起点和终点的 UTC 时间、原始价格显示一个半透明测量范围及连接线。测量标签 SHALL 显示有符号价格差、起点价格为正时的百分比变化、经过的主图 K 线间隔数和时间跨度；存在 `priceScale` 与 `minMove` 元数据时 SHALL 同时显示 tick 数。拖动释放后，测量 SHALL 保持在相同数据坐标上，直到下一次测量、选择其他工具或取消。单个图表至多显示一项测量；新测量替换旧项。

#### Scenario: 绘制测量并计算读数
- **WHEN** 用户从价格 100 的 K 线拖到价格 110 的第四根后释放
- **THEN** 图表显示测量范围及 +10.00、+10.00%、三根间隔和对应时间跨度；有品种最小价格变动元数据时同时显示 tick 数

#### Scenario: 测量固定于数据坐标
- **WHEN** 测量释放后平移、缩放图表或调整容器尺寸
- **THEN** 测量端点仍锚定原来的行情时间与价格

#### Scenario: 替换或取消测量
- **WHEN** 用户开始另一项测量、选择其他工具或按 Escape
- **THEN** 新测量替换旧项；选择其他工具或 Escape 清除测量，Escape 并恢复光标工具

#### Scenario: 测量不进入历史和布局
- **WHEN** 撤销、重做或保存布局
- **THEN** 临时测量不创建绘图历史项，也不写入布局

#### Scenario: 触摸测量与双指缩放
- **WHEN** 单指在 Measure 模式拖动后再开始双指手势
- **THEN** 单指可创建测量，双指手势取消尚未释放的测量并正常执行图表缩放
