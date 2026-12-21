# components/trading-chart Specification (delta)

## MODIFIED Requirements

### Requirement: 顶栏

组件顶部 SHALL 有高 38px 的顶栏。左组自左向右依次为：品种搜索、对比、周期、图表样式、指标、指标模板、撤销、重做；右组靠右依次为：保存、布局管理、分隔线、快速搜索、设置、全屏、快照。按钮高 38px、文字 14px；可用按钮悬停时显示圆角浅色底，切换类按钮激活时显示激活底色；每个按钮 SHALL 带悬停提示，其文字与 `aria-label` 一致。

#### Scenario: 顶栏按钮顺序
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏的按钮按上述顺序出现，且品种按钮显示当前品种代码

#### Scenario: 可用对话框入口
- **WHEN** 在浏览器中渲染 `TradingChart` 且布局存储可用
- **THEN** 品种搜索、指标、设置、Save chart layout 和 Chart layouts 入口可用，其余尚未实现的顶栏工具保持禁用

### Requirement: 后续阶段才可用的控件

对比、指标模板、快速搜索、快照、斐波那契、形态、预测测量、标注、图标、测量和放大 SHALL 继续为不可用控件。Timezone 与 Session 入口在有可选择时区/有效 session 时 SHALL 可用；缺少有效 session 时 Session 入口显示 All hours 且不可用。光标选择、趋势/水平线/射线/矩形绘图、磁吸、保持绘图模式、锁定、隐藏、清除和对象树 SHALL 按本变更绘图规则可用。撤销和重做 SHALL 在未实现历史记录时保持不可用。Save chart layout 与 Chart layouts 在布局存储被显式禁用，或未提供自定义适配器且浏览器本地存储不可用时 SHALL 不可用并提供提示。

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
- **WHEN** 点击对比或任一尚未接入的工具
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

#### Scenario: 布局存储不可用
- **WHEN** `layoutStorage` 为 `null`，或未提供自定义适配器且浏览器本地存储不可用
- **THEN** Save chart layout 与 Chart layouts 带有不可用状态，且不会读写浏览器存储

## ADDED Requirements

### Requirement: 布局存储适配器

`TradingChartProps.layoutStorage` SHALL 接受布局存储适配器或 `null`。省略该属性时，浏览器 SHALL 使用内置的本地存储；提供适配器时，所有列表、读取、保存和删除操作 SHALL 通过该适配器完成。服务端渲染 SHALL 不访问浏览器存储。存储操作失败 SHALL 显示错误提示且保留当前图表状态。

#### Scenario: 默认与自定义存储
- **WHEN** 在浏览器中省略 `layoutStorage`，或显式提供适配器
- **THEN** 布局分别保存到本地存储，或仅通过提供的适配器读取和写入

#### Scenario: 存储错误
- **WHEN** 布局存储的读取、保存或删除操作失败
- **THEN** 图表保持可用，当前图表状态不被清空，并向用户显示失败提示

### Requirement: 布局内容

保存的单图布局 SHALL 包含品种代码、周期、图表样式、主题、价格轴模式/侧边/倒置/手动范围、显示时区、session 模式、状态行显示选项、指标配置和绘图对象。布局 SHALL 不包含 Datafeed 函数、K 线历史或当前可见时间范围；布局版本 SHALL 可用于识别不支持的内容格式。

#### Scenario: 序列化单图状态
- **WHEN** 保存一个含指标、绘图和手动价格轴设置的图表
- **THEN** 布局保留上述配置，但不包含行情条目、Datafeed 或临时的十字光标/绘图预览

#### Scenario: 可见范围不持久化
- **WHEN** 用户加载一个先前保存的布局
- **THEN** 图表使用当前行情源并显示默认的最新数据视野，不恢复保存时的平移时间范围

### Requirement: 保存布局

激活 Save chart layout SHALL 打开可访问的命名对话框。名称为空或仅含空白时不得保存；确认后布局 SHALL 被保存并出现在 Chart layouts 列表中。已加载布局再次保存时 SHALL 覆盖该布局；另存为 SHALL 创建新布局。关闭或取消对话框不得写入存储。布局仅在用户显式保存时更新，不自动保存。

#### Scenario: 保存命名布局
- **WHEN** 输入有效名称并确认 Save chart layout
- **THEN** 当前图表配置保存一次，布局管理器能列出该名称

#### Scenario: 空名称与取消
- **WHEN** 名称为空时确认，或关闭对话框而未确认
- **THEN** 布局不保存且已保存列表不变

### Requirement: 布局管理与加载

Chart layouts SHALL 打开可访问的管理界面，列出布局名称并提供加载和删除操作。加载布局 SHALL 使用当前数据源重新解析布局中的品种并读取行情；对缺失、无效或不支持的布局 SHALL 保留当前状态并显示错误。应用完整布局后 SHALL 关闭管理界面。

#### Scenario: 加载与删除
- **WHEN** 用户从列表加载一个布局，随后删除另一个布局
- **THEN** 图表应用被选布局，列表仅移除被删除项

#### Scenario: 无法解析布局品种
- **WHEN** 当前 Datafeed 无法解析所存品种
- **THEN** 当前图表状态和已加载行情保持不变，显示布局加载失败提示

### Requirement: 受控属性与布局加载

加载布局时，`data` 属性 SHALL 保持优先且布局不得替换或序列化该数组。受控的 `interval`、`chartStyle` 和 `indicators` SHALL 保持由属性控制；图表 SHALL 调用现有回调请求布局中的值，并等待父级属性更新后应用这些值。其余非受控布局状态可在加载事务中恢复。

#### Scenario: 受控属性保持权威
- **WHEN** 加载布局时父级控制 `interval` 或 `chartStyle`
- **THEN** 图表通知相应回调但在属性更新前继续显示当前受控值

#### Scenario: 外部数据保持优先
- **WHEN** `data` 与 `layoutStorage` 同时提供并加载布局
- **THEN** 图表继续使用当前 `data`，布局不替换或存储原始 K 线
