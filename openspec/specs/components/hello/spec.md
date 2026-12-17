# components/hello Specification

## Purpose
Defines the behaviour and public surface of the `Hello` placeholder component,
the first component exported by the library.

## Requirements

### Requirement: Greeting text
The library SHALL provide a `Hello` component that renders one root element containing the text `Hello, <name>!`, where `<name>` is the value of the `name` prop.

#### Scenario: Default greeting
- **WHEN** `Hello` is rendered without props
- **THEN** the text `Hello, World!` is shown

#### Scenario: Custom greeting
- **WHEN** `Hello` is rendered with `name="Charts"`
- **THEN** the text `Hello, Charts!` is shown

### Requirement: Root class name
The root element rendered by `Hello` SHALL carry the base class name `tc-hello`.

#### Scenario: Base class only
- **WHEN** `Hello` is rendered without a `className` prop
- **THEN** the root element has exactly the class `tc-hello`

### Requirement: Extra class names
The component SHALL accept a `className` prop and append its value after the base class name, separated by one space, without leading, trailing, or duplicated whitespace.

#### Scenario: Extra class names are appended
- **WHEN** `Hello` is rendered with `className="extra another"`
- **THEN** the root element has the classes `tc-hello`, `extra`, and `another`, in that order

### Requirement: Identical server rendering
`Hello` SHALL produce the same markup when rendered on the server as it does in the browser.

#### Scenario: Static markup is stable
- **WHEN** `Hello` is rendered with `name="SSR"` to static markup
- **THEN** the output is exactly `<div class="tc-hello">Hello, SSR!</div>`

### Requirement: Public exports
The package root entry SHALL export the `Hello` component and its `HelloProps` type.

#### Scenario: Import from the package root
- **WHEN** a consumer imports from the package root
- **THEN** `Hello` is available as a named export and `HelloProps` as an exported type
