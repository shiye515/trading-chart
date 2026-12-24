---
'trading-chart-pro': major
---

Rename the published package from `@shiye515/trading-chart` to
`trading-chart-pro`. Installers must update their dependency and import
specifiers. Browser `localStorage` keys for layouts, indicator templates and
grid workspaces now use the `trading-chart-pro:` prefix, so previously saved
data is not picked up by the renamed package.
