# packaging/npm-package Specification

## Purpose
Defines the contract consumers rely on when they install the published npm
package: how it is imported, how its type declarations resolve, what the
tarball contains, and how it treats React.

## Requirements

### Requirement: Dual module formats
The package root SHALL be importable both as an ES module and as a CommonJS module, and both entry points SHALL expose the same named exports.

#### Scenario: ES module import
- **WHEN** a consumer in a Node ES module context imports the package by name
- **THEN** the import resolves to an ES module file and every public named export is available

#### Scenario: CommonJS require
- **WHEN** a consumer in a Node CommonJS context requires the package by name
- **THEN** the require resolves to a CommonJS file and the same named exports are available

#### Scenario: Both entry points behave identically
- **WHEN** the `Hello` component is server-rendered through each entry point
- **THEN** the resulting markup is identical

### Requirement: Type declarations resolve in every consumer resolution mode
The package MUST ship type declarations that resolve under Node10, Node16 from CommonJS, Node16 from ES module, and bundler module resolution, and CommonJS consumers MUST receive CommonJS-format declarations.

#### Scenario: Package types check
- **WHEN** the packed tarball is analysed with a package types checker
- **THEN** every resolution mode is reported as valid, with no problems

#### Scenario: Consumers typecheck with strict declaration checking
- **WHEN** a consumer project with `skipLibCheck` disabled imports the package under Node10 resolution (TypeScript 5.9, the last line that still offers it), NodeNext resolution, bundler resolution, or Node16 resolution from an ES module
- **THEN** type checking passes with no errors raised from inside the package's declarations

#### Scenario: CommonJS consumers typecheck
- **WHEN** a CommonJS consumer imports the package under Node16 or NodeNext resolution with `skipLibCheck` enabled, the default the TypeScript documentation recommends
- **THEN** type checking passes with no errors raised from inside the package's declarations

### Requirement: The tarball contains only distributable files
The published tarball SHALL contain the build output, the package manifest, the license, and the readme, plus a changelog once one exists, and nothing else.

#### Scenario: Tarball contents
- **WHEN** the package is packed
- **THEN** the tarball lists only build output, `package.json`, `LICENSE`, and `README.md`, with no source, test, or configuration files

### Requirement: React is a peer dependency
The package MUST declare `react` as a peer dependency with the range `^18.0.0 || ^19.0.0`, MUST NOT include React code in its build output, and MUST declare that it has no side effects.

#### Scenario: React stays external
- **WHEN** the build output is inspected
- **THEN** React is referenced only through imports or requires of `react` packages and no React code is included

#### Scenario: Manifest declares the peer range
- **WHEN** the package manifest is read
- **THEN** `react` appears in `peerDependencies` with the range `^18.0.0 || ^19.0.0`, does not appear in `dependencies`, and `sideEffects` is `false`

### Requirement: Public scoped publishing
The package MUST be configured to publish with public access.

#### Scenario: Manifest publish settings
- **WHEN** the package manifest is read
- **THEN** publish access is set to `public`

### Requirement: Indicator template storage exports
包根 SHALL 通过 ESM 与 CommonJS 入口导出 `IndicatorTemplateStorage`、`IndicatorTemplateRecord`、`IndicatorTemplateSummary`、`IndicatorTemplateEntry` 类型及 `createLocalStorageIndicatorTemplateStorage` 工厂函数。

#### Scenario: 两种模块格式均可使用模板存储 API
- **WHEN** 消费者从包根以 ESM import 或 CommonJS require 引用模板存储 API
- **THEN** 工厂函数可调用，类型声明可用于实现自定义模板存储适配器
