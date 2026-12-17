# Design

## Context

See proposal.md for motivation. Facts that shaped the approach, all checked on
2026-12-13 against the npm registry, the GitHub API and a throwaway project:

- **The ecosystem just split on TypeScript.** `typescript@7.0.2` is `latest`.
  It is the native compiler and its package no longer ships the legacy
  JavaScript compiler API. `typescript-eslint@8.75.0` still declares the peer
  range `typescript <6.1.0`, so ESLint cannot lint TypeScript 7.
- **The official baseline moved.** `create-vite` 9.4 (`react-ts`) now ships
  TypeScript `~7.0.2`, Vite 8, and oxlint instead of ESLint.
- **The name is taken.** Unscoped `trading-chart` exists on npm (0.0.1,
  another maintainer). The GitHub repository `shiye515/trading-chart` does not
  exist.
- **The owner's machine** runs Node 26.5.0 (single version, Homebrew) and
  pnpm 11.17.0. npm is not logged in. No git `user.name` or `user.email` is
  configured in any scope.
- **pnpm 11 holds back freshly published versions.** In the scratch run,
  `@arethetypeswrong/cli@0.18.6`, published less than a day earlier, needed an
  entry in `minimumReleaseAgeExclude` before it would resolve, while
  `jsdom@31.2.0`, published two days earlier, resolved normally. The default
  waiting period is not printed anywhere and was not determined.

## Goals / Non-Goals

**Goals:**

- Prove the full path: source, build, typed dual-format package, tests against
  the built package, pack.
- One command is the gate, and CI runs exactly that command.
- Every tool choice is recorded with the alternative it beat.

**Non-Goals:**

- No workspace or monorepo layout.
- No typed (type-aware) lint rules.
- No bundle-size budgets and no coverage thresholds.

## Decisions

### 1. pnpm as the package manager (alternative: npm)

The owner's other projects already use pnpm. Its strict `node_modules` layout
turns phantom dependencies into local failures instead of failures in
consumers' builds. The version is pinned through `packageManager`, so
contributors and CI run the same release. Cost: contributors install pnpm once,
and a fix published minutes ago does not resolve until it has aged in. Each
exception is one visible line in `pnpm-workspace.yaml`.

### 2. TypeScript 7.0 for typecheck and declaration emit (alternative: 6.0)

6.0 is the last JavaScript-based line and exists for tools that still need the
old compiler API. 7.0 is what a new project gets today. Microsoft reports it to
be roughly ten times faster. That was not measured here.

Consequence, recorded as a project rule: any tool that needs the legacy
compiler API (typescript-eslint, tsup's declaration bundling, API Extractor)
is not available.

### 3. oxlint for linting (alternative: ESLint 10 + typescript-eslint)

typescript-eslint cannot run on TypeScript 7, and oxlint is what `create-vite`
ships. It includes the React hooks rules and linted the seven-file scratch
project in about 60 ms. Trade-off: no typed rules and a smaller plugin
ecosystem. oxlint's optional type-aware mode (`tsrs`) is left off.

Scratch finding: without a `.gitignore`, oxlint walked `node_modules` and
linted 13,180 files. `ignorePatterns` is therefore written out explicitly
instead of relying on implicit behaviour.

### 4. Prettier 3 for formatting (alternative: oxfmt)

oxfmt is still `0.x`. Style: no semicolons, single quotes.

### 5. Vite 8 library mode for the JavaScript build (alternative: tsup)

Vite is already a peer dependency of Vitest 5, so build and tests share one
bundler. It also processes CSS in library mode, which matters once components
have styles. tsup's declaration pipeline needs the legacy compiler API, and
tsup 9 is two months old on a new bundler core.

Two details only a real run reveals: the output file is named after the
package unless `fileName` is set, and TypeScript 7 stops with `TS5011` unless
`rootDir` is set explicitly when declarations are emitted. One more: with
`outDir` removed, the same command succeeds and writes declarations next to
the sources. `tsconfig.build.json` is therefore the only config that emits,
and it always sets `outDir`.

### 6. Declarations emitted by `tsc`, unbundled (alternative: a d.ts bundler)

`tsc --emitDeclarationOnly` needs no extra tool and no legacy compiler API, and
the types stay tree-shakable. It brings two rules:

- Relative imports in `src/` carry explicit `.js` extensions, so the emitted
  declarations resolve under Node16 and NodeNext resolution.
- CommonJS consumers need CommonJS-format declarations, so `src/index.cts`
  re-exports the root and the `require` condition points at
  `dist/index.d.cts`.

Verified in the scratch project: a package-types check passes for Node10,
Node16 from CommonJS, Node16 from ES module, and bundler. The consumer matrix
below was then measured on the packed tarball, and it corrected an earlier
claim that every mode passed with `skipLibCheck` off:

| Consumer, `skipLibCheck` off | TS 5.9 | TS 6.0 | TS 7.0 |
| --- | --- | --- | --- |
| node10 | pass | deprecated (removed in 7.0) | removed |
| node16 from ESM | pass | pass | pass |
| node16 from CJS | fails (`TS1479`) | fails (`TS1479`) | fails (`TS1479`) |
| NodeNext (ESM and CJS) | pass | pass | pass |
| bundler | pass | pass | pass |
| node16 from CJS, `skipLibCheck` on | pass | pass | pass |

Two facts drive the trade-off. TypeScript 7 removed Node10 resolution
entirely, so Node10 consumers are only reachable on TypeScript 5.9; the
manifest keeps `main`/`types` so the package resolves for them and the
package-types checker stays green. The `TS1479` failure is inherent to
multi-file declarations: in `index.d.cts`, the specifier `./index.js` can
only map to the ESM-format `index.d.ts`, and fixing it would require a
parallel CJS-format declaration tree per module — exactly what a d.ts
bundler exists for. With `skipLibCheck` on, the default the TypeScript
documentation recommends, every mode passes, NodeNext passes strict in every
line, and the CommonJS-format entry point (`index.d.cts`) still satisfies
the package-types checker.

### 7. Package manifest

- `exports` nests `import` and `require`, each with its own `types`. A top
  level `types` first would be picked up by CommonJS consumers and break them.
- `main`, `module`, and `types` stay at the top level for Node10 tooling.
- `files: ["dist"]`, `sideEffects: false`, `peerDependencies.react`
  `^18.0.0 || ^19.0.0`, `publishConfig.access: "public"`.
- No `engines`. It is a browser library with no Node requirement, and pnpm
  enforces `engines` on consumers. publint prints a suggestion for this. It is
  accepted on purpose.

### 8. Two Vitest projects

- `unit`: jsdom, Testing Library, tests colocated with components.
- `package`: Node. It starts a real Node process that imports the package by
  its own name, so resolution goes through the published `exports` map instead
  of Vite's resolver.

### 9. One quality gate

`pnpm check` runs lint, format check, typecheck, unit tests with coverage,
build, package tests, then publint and a package-types check. CI runs the same
command on Node 22, 24 and 26 with a frozen lockfile.

### 10. Release: Changesets 3 and `changesets/action@v2`

The action's inputs are now `publish-script` and `version-script`. Publishing
goes through `changeset publish`, which calls `npm publish` in a single-package
repository. Provenance and trusted publishing (OIDC) are npm CLI features.
pnpm 11 has no `--provenance` flag. Authentication: the `NPM_TOKEN` secret when
it is set, otherwise a trusted publisher configured on npmjs.com.

### 11. Commit hygiene

husky, lint-staged and commitlint enforce Conventional Commits. The pre-commit
hook checks staged files only. The full gate stays in CI.

### 12. Package identity and license, provisional

`@shiye515/trading-chart`, repository `shiye515/trading-chart`, copyright
`shiye515`, MIT license. The first three are derived from the authenticated
GitHub account. The specs never name the package, so a rename is a find and
replace.

MIT is the license of React itself and of the component libraries checked on
the registry (MUI, Chakra, Mantine, Ant Design, Radix). Apache-2.0, the
choice of TradingView's Lightweight Charts, is the alternative. It adds an
explicit patent grant and a notice file.

### 13. Agent workflow

OpenSpec with the `spec-driven` schema. `openspec/config.yaml` holds the
constraints and the operational rules. `AGENTS.md` is the entry point for
agents. Specs describe behaviour only (`components/*`, `packaging/*`). Gates,
releases and commit policy live in the config and in `AGENTS.md`, not in specs.

## Risks / Trade-offs

- [A future tool needs the legacy TypeScript compiler API] → It is ruled out by
  design. If it becomes unavoidable, pin `typescript` to `~6.0` for that tool
  and revisit decision 2.
- [The `.js` extension import convention is unfamiliar to React developers] →
  It is documented in `AGENTS.md` and `CONTRIBUTING.md`. `tsc` fails fast on a
  wrong path and the package tests catch broken declarations.
- [CI and release workflows cannot run before the repository is pushed] → Only
  the YAML syntax is validated. Action versions are the current majors
  (`checkout` v7, `setup-node` v7, `pnpm/action-setup` v6, `changesets/action`
  v2). Expect adjustments on the first push.
- [jsdom 31 needs Node 22.22 or later on the 22 line] → CI uses the latest
  patch of each line. `.nvmrc` is 26.
- [The single-job release workflow grants `id-token: write` next to pull
  request permissions] → Accepted at this size. The multi-job trusted
  publishing layout in the Changesets guide is the upgrade path.
- [No git identity is configured] → This change makes no commit. The owner sets
  `user.name` and `user.email` and makes the first commit.

## Migration Plan

Greenfield. Nothing is published, committed, or tagged, so rollback is
deleting files.

## Open Questions

- The final npm package name and scope.
- The copyright holder name that goes into the license.
- Where the repository will be hosted. The CI and release workflows assume
  `shiye515/trading-chart` on GitHub.

None of these changes the specs, the approach, or the task breakdown. Each is
a find and replace in the manifest, the readme, the package test and the
changeset, or one field in the workflows.
