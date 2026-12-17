# AGENTS.md

Working agreements for coding agents and humans in this repository.

## Project

`@shiye515/trading-chart` — an open-source React component library for
trading charts. Single package at the repository root: source in `src/`,
published build output in `dist/`. Development is planned with OpenSpec;
active changes live in `openspec/changes/`.

## Stack

| Concern         | Tool                                  |
| --------------- | ------------------------------------- |
| Package manager | pnpm 11 (pinned via `packageManager`) |
| Language        | TypeScript 7 (native compiler)        |
| Build           | Vite 8 library mode (ESM + CJS)       |
| Declarations    | `tsc --emitDeclarationOnly`           |
| Tests           | Vitest 5 + Testing Library            |
| Lint            | oxlint                                |
| Format          | Prettier 3                            |

## Commands

| Command              | Purpose                                        |
| -------------------- | ---------------------------------------------- |
| `pnpm install`       | Install dependencies                           |
| `pnpm lint`          | Lint with oxlint                               |
| `pnpm lint:package`  | publint and package-types check on the tarball |
| `pnpm format`        | Format with Prettier                           |
| `pnpm format:check`  | Check formatting                               |
| `pnpm typecheck`     | Typecheck all projects (`tsc -b`)              |
| `pnpm test`          | Unit tests                                     |
| `pnpm test:watch`    | Unit tests in watch mode                       |
| `pnpm test:coverage` | Unit tests with coverage                       |
| `pnpm test:package`  | Tests against the built package in `dist/`     |
| `pnpm build`         | Vite library build, then declaration emit      |
| `pnpm check`         | The full gate; CI runs exactly this            |

## The quality gate

`pnpm check` runs, in order: `lint`, `format:check`, `typecheck`,
`test:coverage`, `build`, `test:package`, `lint:package`. CI runs exactly
this command and nothing else. `test:package` and `lint:package` need
`dist/`, so they only mean anything after `build` — which is why the gate
builds in the middle instead of at the start.

The GitHub Actions workflows have never executed anywhere yet; treat them as
unverified until the repository is pushed to GitHub and the first run has
passed.

## Source layout

- `src/components/<Name>/<Name>.tsx` — one component per directory
- `src/components/<Name>/index.ts` — barrel
- `src/index.ts` — package root entry; re-exports the public API
- `src/index.cts` — CommonJS declaration entry; re-exports `./index.js`
- `src/components/<Name>/<Name>.test.tsx` — unit tests colocated with the component
- `tests/package/` — tests that run against the built package through its real `exports` map

## Rules

- Relative imports inside `src/` always carry an explicit `.js` extension
  (`from './Hello.js'`). The declaration build resolves under Node16 because
  of it, and `tsc` fails fast on a wrong path.
- Only `tsconfig.build.json` emits anything. It always sets `outDir` and
  `rootDir`; every other config has `noEmit: true`.
- React is a peer dependency and is never bundled into the published output.
- All documentation, code comments, and commit messages are written in English.
- Commit messages follow Conventional Commits (`feat: …`, `fix: …`), enforced
  by commitlint; the pre-commit hook runs oxlint and Prettier on staged files.
- A change to the published package or its public API must add a changeset
  under `.changeset/` (contributors: `pnpm changeset`).
- Versioning and publishing are Changesets-driven and happen only in CI.
  Never run `changeset version` in the repository, and never run
  `changeset publish` / `npm publish` anywhere outside CI.
- Never commit, push, tag, or publish unless the user explicitly asks for it
  in the current request.
