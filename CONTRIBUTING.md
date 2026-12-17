# Contributing

Thanks for your interest in contributing! This guide grows as the project
tooling lands.

## Development setup

1. Install Node.js 22 or later and pnpm 11 or later.
2. Run `pnpm install`.

## Commands

| Command             | Purpose                                        |
| ------------------- | ---------------------------------------------- |
| `pnpm install`      | Install dependencies                           |
| `pnpm check`        | The full quality gate; CI runs exactly this    |
| `pnpm lint`         | Lint with oxlint                               |
| `pnpm format`       | Format with Prettier                           |
| `pnpm typecheck`    | Typecheck all projects                         |
| `pnpm test`         | Unit tests                                     |
| `pnpm test:package` | Tests against the built package                |
| `pnpm build`        | Build `dist/` (ESM, CJS, and declarations)     |
| `pnpm changeset`    | Add a changeset for a published-package change |

`pnpm test:package` and `pnpm lint:package` need `pnpm build` to run first.

## Commit convention

Commits follow [Conventional Commits](https://www.conventionalcommits.org):
`type(scope): description`, for example `feat: add candlestick chart` or
`fix(hello): trim class names`. commitlint enforces the format on every
commit message, and a pre-commit hook runs oxlint and Prettier on staged
files.

Never create commits on someone else's behalf unless they explicitly asked
for it. Commits, pushes, tags, and releases are always deliberate human
actions.

## Continuous integration

Every push to `main` and every pull request runs the CI workflow, which is
exactly one command per environment: `pnpm check` on Node 22, 24, and 26.
There is no separate CI lint or test job — if `pnpm check` passes locally,
CI runs the same thing. Dependencies are updated weekly by Dependabot.

## Releases

Releases are automated with [Changesets](https://changesets.dev) and run
entirely in CI — never on a developer machine.

1. After a change that affects the published package or its public API, add
   a changeset describing the user-visible change:
   `pnpm changeset`
2. Open a pull request. CI runs the `check` gate.
3. When the PR merges to `main`, a release workflow opens a **Version PR**
   that consumes the changesets, bumps the version, and updates
   `CHANGELOG.md`.
4. When the Version PR merges, the same workflow builds the package and
   publishes it to npm with provenance.

Nobody runs `pnpm version`, `npm publish`, or `pnpm release` locally;
publishing happens only through CI.
