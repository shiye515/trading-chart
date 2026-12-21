# Spec Delta

## ADDED Requirements

### Requirement: Indicator template storage exports
包根 SHALL 通过 ESM 与 CommonJS 入口导出 `IndicatorTemplateStorage`、`IndicatorTemplateRecord`、`IndicatorTemplateSummary`、`IndicatorTemplateEntry` 类型及 `createLocalStorageIndicatorTemplateStorage` 工厂函数。

#### Scenario: 两种模块格式均可使用模板存储 API
- **WHEN** 消费者从包根以 ESM import 或 CommonJS require 引用模板存储 API
- **THEN** 工厂函数可调用，类型声明可用于实现自定义模板存储适配器
