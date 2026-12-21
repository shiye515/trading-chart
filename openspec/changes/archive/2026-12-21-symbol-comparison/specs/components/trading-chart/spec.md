# Spec Delta

## MODIFIED Requirements

### Requirement: 顶栏

组件顶部 SHALL 有高 38px 的顶栏。左组自左向右依次为：品种搜索、对比、周期、图表样式、指标、指标模板、撤销、重做；右组靠右依次为：保存、布局管理、分隔线、快速搜索、设置、全屏、快照。按钮高 38px、文字 14px；可用按钮悬停时显示圆角浅色底，切换类按钮激活时显示激活底色；每个按钮 SHALL 带悬停提示，其文字与 `aria-label` 一致。

#### Scenario: 顶栏按钮顺序
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏的按钮按上述顺序出现，且品种按钮显示当前品种代码

#### Scenario: 可用对话框入口
- **WHEN** 渲染 `TradingChart` 且提供行情源、未传入静态 `data`
- **THEN** Compare、品种搜索、指标和设置入口可用，其余尚未实现的顶栏工具保持禁用

### Requirement: 后续阶段才可用的控件

指标模板、保存、布局管理、快速搜索、快照、斐波那契、形态、预测测量、标注、图标、测量和放大 SHALL 继续为不可用控件。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用；其他情况下 SHALL 不可用并提供提示。Timezone 与 Session 入口在有可选择时区/有效 session 时 SHALL 可用；缺少有效 session 时 Session 入口显示 All hours 且不可用。光标选择、趋势/水平线/射线/矩形绘图、磁吸、保持绘图模式、锁定、隐藏、清除和对象树 SHALL 按本变更绘图规则可用。撤销和重做 SHALL 在未实现历史记录时保持不可用。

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

### Requirement: 离线合成行情源

包根 SHALL 导出 `createSyntheticDatafeed()`，返回实现全部六方法的独立行情源。它 SHALL 搜索及解析 DEMO、ACME 和 ALT；三个品种 SHALL 具有确定、互不相同的离线价格序列，且 DEMO 保持既有序列不变。历史 SHALL 有限、可分页且重叠窗口内的已结束分钟一致；实时快照 SHALL 按时钟更新当前分钟并跨分钟追加，全程不得访问网络。最后一个订阅取消后 SHALL 停止推送并释放计时器。

#### Scenario: 离线接入
- **WHEN** 显式传入工厂实例，使用可控时钟从同分钟推进至下一分钟，再卸载图表
- **THEN** 一分钟图先更新末根再增加一根，卸载后无计时器或网络请求

#### Scenario: 离线 Compare 品种可搜索与解析
- **WHEN** 使用 `createSyntheticDatafeed()` 搜索 ACME 或 ALT 并解析任一结果
- **THEN** 返回对应的 Synthetic 品种元数据和离线行情，不请求网络

#### Scenario: DEMO 序列保持兼容
- **WHEN** 使用 `createSyntheticDatafeed()` 读取 DEMO 的历史或实时快照
- **THEN** DEMO 保持原有确定性序列和分页行为

#### Scenario: 多品种订阅隔离
- **WHEN** 同一 synthetic Datafeed 同时订阅 DEMO 与 ACME，随后只取消 ACME
- **THEN** ACME 订阅停止且 DEMO 继续更新；取消 DEMO 后共享计时器停止

## ADDED Requirements

### Requirement: Compare 符号选择

Compare SHALL 使用当前 Datafeed 的符号搜索结果添加一个或多个唯一比较品种，并保持主品种不变。静态 `data` 模式或没有 Datafeed 时 Compare SHALL 不可用。未知或无法解析的比较品种不得使主图失效。

#### Scenario: 搜索并添加比较品种
- **WHEN** 用户在 Compare 搜索中选择有效品种
- **THEN** 该品种作为比较序列加入图表，主品种和主图数据保持不变

#### Scenario: 不添加重复品种
- **WHEN** 用户选择已在比较列表中的品种
- **THEN** 图表不增加第二条相同比较序列

#### Scenario: Datafeed 不可用
- **WHEN** 传入静态 `data` 或没有连接 Datafeed
- **THEN** Compare 控件显示不可用提示，不打开搜索且不发起网络请求

#### Scenario: 比较品种解析失败
- **WHEN** Datafeed 无法解析或读取比较品种
- **THEN** 主图保持可用，该比较项显示无数据状态并可被移除

### Requirement: 比较序列绘制与百分比定标

每个有效比较品种 SHALL 以独立颜色的折线叠加在主图时间轴上。比较值 SHALL 相对于该品种在当前可见范围内的首个有效收盘价归一化；添加首个比较品种时价格轴 SHALL 自动切换为百分比模式，移除比较品种后轴模式保持当前值。

#### Scenario: 比较走势归一化
- **WHEN** 比较品种在可见区间首个有效收盘为 100，后续收盘为 110
- **THEN** 百分比轴上的比较折线对应 +10%，且主图蜡烛仍使用主品种数据

#### Scenario: 多个比较品种
- **WHEN** 添加两个不同的比较品种
- **THEN** 两条折线共享主图时间轴且使用可区分的颜色，不创建独立窗格或价格轴

#### Scenario: 缺失时间点
- **WHEN** 比较品种在某个主图时间点没有行情
- **THEN** 该处显示折线缺口，不合成比较行情

#### Scenario: 切换价格轴模式
- **WHEN** 添加比较品种后用户选择其他可用价格轴模式
- **THEN** 主序列与比较折线继续使用当前轴模式绘制

### Requirement: 比较图例管理

图例 SHALL 为每个比较品种显示颜色标识、品种名称或代码及当前比较涨跌幅，并提供带无障碍名称的移除操作。比较数值 SHALL 跟随十字光标所指时间；指针离开主图后显示最新有效值。

#### Scenario: 比较值跟随十字光标
- **WHEN** 十字光标移到有主品种和比较品种行情的时间点
- **THEN** 比较图例显示该时间点相对可见区间基准的百分比变化

#### Scenario: 移除一条比较序列
- **WHEN** 用户移除一个比较品种
- **THEN** 只移除该品种的折线和图例项，主序列及其他比较品种保持不变

### Requirement: 比较品种生命周期与布局

比较品种 SHALL 随周期、session、行情源和主品种变化重新获取当前行情，并在移除、行情源切换或组件卸载时停止旧请求和订阅。主品种切换 SHALL 保留已配置的比较品种。保存布局 SHALL 保存比较品种代码；加载布局时 SHALL 使用当前 Datafeed 重新解析这些代码。缺少该字段的旧布局 SHALL 按空比较列表加载。

#### Scenario: 比较品种随周期更新
- **WHEN** 主图切换周期或 Regular/Extended 模式
- **THEN** 每个比较序列使用同一周期和 session 数据重新对齐，主图时间窗口保持不变

#### Scenario: 移除比较品种释放订阅
- **WHEN** 移除已开始订阅的比较品种
- **THEN** 该订阅只取消一次，不影响主品种和其他比较品种订阅

#### Scenario: 比较品种随布局恢复
- **WHEN** 保存后加载一个含比较品种的布局
- **THEN** 比较品种代码恢复并由当前 Datafeed 重新加载行情；布局不包含历史 K 线或 Datafeed 对象

#### Scenario: 读取旧布局
- **WHEN** 加载没有比较品种字段的旧布局
- **THEN** 图表正常加载且不添加比较序列
