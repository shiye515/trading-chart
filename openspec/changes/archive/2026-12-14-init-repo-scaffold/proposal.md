# Proposal

## Why

The repository is empty: no toolchain, no quality gate, no way to publish to
npm. Every later component depends on that pipeline, so it must be proven
first. A hello-world placeholder is the smallest thing that exercises the path
from source to a consumable npm package.

## What Changes

- Bootstrap a single-package npm library, `@shiye515/trading-chart`
  (provisional: unscoped `trading-chart` is taken on npm).
- Add a `Hello` placeholder component exported from the package root, with
  unit tests.
- Build ESM and CommonJS outputs with TypeScript declarations that resolve in
  every consumer resolution mode.
- Add one quality gate, `pnpm check`: lint, format check, typecheck, unit
  tests, build, built-package tests, and manifest checks.
- Add GitHub Actions CI for every push and pull request.
- Add Changesets release automation: version pull requests and `npm publish`
  from CI with provenance.
- Add community files (license, contributing guide, code of conduct, security
  policy, issue and PR templates) and `AGENTS.md`.

### Non-Goals

- No real chart components, styling strategy, or design tokens.
- No docs site, playground, or Storybook.
- No monorepo split; no UMD or CDN bundle.
- No commit, tag, push, or npm publish is performed by this change.

## Capabilities

### New Capabilities

- `components/hello`: behaviour and public exports of the `Hello` placeholder.
- `packaging/npm-package`: the consumer contract of the installed package:
  entry formats, type declarations, contents, and React handling.

### Modified Capabilities

None. No specs exist.

## Impact

- **Code**: new `src/` tree and Vite, TypeScript, oxlint, and Prettier config.
- **Public API**: introduces the root entry (`Hello`, `HelloProps`) and the
  npm manifest: `exports`, the React peer dependency, and publish settings.
- **Dependencies**: dev toolchain only, no runtime dependencies.
- **Systems**: CI and release workflows assume the GitHub repository
  `shiye515/trading-chart`, which does not exist yet.
