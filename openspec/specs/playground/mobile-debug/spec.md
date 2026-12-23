# playground/mobile-debug Specification

## Purpose

为图表开发提供单独的移动调试页面，使开发者能在手机或窄屏设备模拟器中直接检查现有图表的响应式布局、触屏交互和页面滚动行为。

## Requirements

### Requirement: 独立移动调试入口

开发 Playground SHALL 提供独立于桌面入口的移动调试路径，并在该路径呈现现有 TradingChart 的移动布局。

#### Scenario: 打开移动调试页面
- **WHEN** 开发者在 Playground 开发服务器打开移动调试路径
- **THEN** 页面呈现现有 TradingChart 的移动调试视图，桌面入口仍可单独访问

### Requirement: 移动视口与页面滚动

移动调试页面 SHALL 适配手机视口宽度且允许页面纵向滚动，以便检查图表周边页面滚动与图表区域自身的触控交互。

#### Scenario: 手机视口加载页面
- **WHEN** 在 390 CSS 像素宽的视口加载移动调试页面
- **THEN** 页面不产生文档级横向溢出，图表宽度不超过视口且图表区域可见

#### Scenario: 图表外纵向滚动
- **WHEN** 用户在图表外的移动页面内容上纵向滑动
- **THEN** 页面正常滚动且图表视野不因此改变
