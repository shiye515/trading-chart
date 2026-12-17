# Tasks

## 1. Package manifest and repository basics

- [x] 1.1 Create `package.json` with the provisional name, `packageManager` pinned to pnpm 11.17.0, the `exports` map from design decision 7, the React peer range, `publishConfig.access`, and no runtime dependencies. Verify with `pnpm pkg get name packageManager exports peerDependencies publishConfig`.
- [x] 1.2 Create `.nvmrc` (26), `.gitignore`, `.gitattributes`, and `.editorconfig`. Verify `node -v` starts with the `.nvmrc` value, `git check-ignore -q` succeeds for `node_modules/a`, `dist/a`, and `coverage/a`, and fails for `pnpm-lock.yaml`.
- [x] 1.3 Add the dev toolchain from design decisions 2 to 6 with `pnpm add -D` and keep whatever pnpm 11 writes to `pnpm-workspace.yaml`. Verify `pnpm install --frozen-lockfile` succeeds and `pnpm ls --depth 0` reports TypeScript 7.0, Vite 8.4, and Vitest 5.1.
- [x] 1.4 Create `README.md` holding requirements and the install command, and a `CONTRIBUTING.md` skeleton. Verify the documented install command runs as written.

## 2. Hello component and unit tests

- [x] 2.1 Create the TypeScript project layout: `tsconfig.json` (solution root), `tsconfig.lib.json` (strict, `react-jsx`, `noEmit`), `tsconfig.node.json`, and `tsconfig.build.json` (the only config that emits, always with `outDir` and `rootDir`). Verify `pnpm exec tsc -b` exits 0 once 2.2 exists.
- [x] 2.2 Implement `src/components/Hello/Hello.tsx`, its `index.ts` barrel, `src/index.ts`, and `src/index.cts`, with relative imports carrying `.js` extensions, to the `components/hello` spec. Verify `pnpm exec tsc -p tsconfig.build.json` emits `dist/index.d.ts`, `dist/index.d.cts`, and `dist/components/Hello/Hello.d.ts` and nothing lands under `src/`.
- [x] 2.3 Add `vite.config.ts` with the `unit` Vitest project, `src/test/setup.ts`, and `src/components/Hello/Hello.test.tsx`. Verify `pnpm exec vitest run --project unit` passes and every scenario of the `components/hello` spec has a matching assertion.
- [x] 2.4 Add `.oxlintrc.json` (explicit `ignorePatterns`), `.prettierrc.json`, and `.prettierignore`. Verify `pnpm exec oxlint` exits 0 and reports only project files, and `pnpm exec prettier --check .` passes after `pnpm exec prettier --write .`.
- [x] 2.5 Write `AGENTS.md` with the source layout, the `.js` extension import rule, test placement, and the rule that only `tsconfig.build.json` emits. Verify every command it names runs as written.

## 3. Build, declarations, and package tests

- [x] 3.1 Add the library build to `vite.config.ts` (ES and CJS, `fileName: index`, sourcemaps, no minification, React external) and the `build` script. Verify `pnpm build` writes `dist/index.js`, `dist/index.cjs`, their maps, and the declarations, and that both JavaScript files reference React only through imports or requires.
- [x] 3.2 Add the `package` Vitest project and `tests/package/index.test.ts`, which starts Node and resolves the package by name through its own `exports` map as an ES module and as CommonJS. Verify `pnpm test:package` passes and asserts the named exports, identical server-rendered markup from both entry points, and the exact markup for `name="SSR"`.
- [x] 3.3 Add the `lint:package` script (`publint`, then a package types check on the packed tarball). Verify it exits 0 and reports Node10, Node16 from CommonJS, Node16 from ES module, and bundler as valid.
- [x] 3.4 Typecheck consumers in a scratch directory outside the repository, each installing the packed tarball, with `skipLibCheck` off: NodeNext (ESM and CommonJS consumers) and bundler under TypeScript 5.9, 6.0, and 7.0; Node16 from an ES module under all three; Node10 under TypeScript 5.9. Verify every `tsc --noEmit` exits 0, and additionally that a Node16 CommonJS consumer passes with `skipLibCheck` on.
- [x] 3.5 Verify the React peer range against React 18 in a scratch consumer that installs the packed tarball with `react@18` and `react-dom@18` and renders `Hello` to static markup. Verify the output is `<div class="tc-hello">Hello, World!</div>`.
- [x] 3.6 Document installation and usage in `README.md` with ES module and CommonJS snippets. Verify both snippets run as written in the scratch consumer from 3.5.

## 4. Quality gate

- [x] 4.1 Add the `lint`, `format`, `format:check`, `typecheck`, `test`, `test:watch`, `test:coverage`, and `check` scripts with `@vitest/coverage-v8` installed. Verify `pnpm check` passes from a clean state after `rm -rf dist coverage`.
- [x] 4.2 Document the gate in `README.md` and `AGENTS.md`: what `pnpm check` runs, in which order, and that CI runs nothing else. Verify the documented command runs as written.

## 5. Commit hygiene

- [x] 5.1 Add husky, lint-staged, and commitlint with the Conventional Commits config. Create `.husky/pre-commit`, `.husky/commit-msg`, `commitlint.config.js`, and the `prepare` script. Verify `git config core.hooksPath` prints `.husky/_`.
- [x] 5.2 Verify the pre-commit hook without committing: stage one file, run `pnpm exec lint-staged`, confirm it reports oxlint and Prettier ran on that file, then unstage with `git restore --staged`.
- [x] 5.3 Verify the commit message hook: `echo "add hello" | pnpm exec commitlint` exits non-zero and `echo "feat: add hello component" | pnpm exec commitlint` exits 0.
- [x] 5.4 Document the commit convention and the rule that commits are never automated in `CONTRIBUTING.md` and `AGENTS.md`.

## 6. Release automation with Changesets

- [x] 6.1 Initialize Changesets with `access` set to `public` and `baseBranch` set to `main`, and add the `changeset`, `version`, and `release` scripts. v3 `changeset init` requires an interactive prompt that cannot run headless, so the config is reproduced from the same `defaultWrittenConfig` the init command serializes. Verify `pnpm exec changeset status` exits 0 in a scratch git mirror of the repository — the repository itself has no commit history by design, which `status` requires.
- [x] 6.2 Add the initial changeset `.changeset/hello-world.md` with a minor bump. Verify `changeset status` in the scratch mirror reports `@shiye515/trading-chart` at minor.
- [x] 6.3 Exercise the version step in a scratch mirror of `package.json` and `.changeset/`, never in the repository. Verify `changeset version` there sets the version to `0.1.0` and writes a `CHANGELOG.md`. The GitHub changelog integration cannot fetch data while the GitHub repository does not exist, so the mirror runs with the built-in changelog; the repository keeps the GitHub integration for CI. Do not run `changeset publish` anywhere.
- [x] 6.4 Document the release flow in `CONTRIBUTING.md` and `AGENTS.md`. Verify every documented command except publish runs as written.

## 7. Continuous integration

- [x] 7.1 Create `.github/workflows/ci.yml`: push to `main` and pull requests, pnpm from `packageManager`, Node 22, 24, and 26, `pnpm install --frozen-lockfile`, `pnpm check`. Verify the YAML parses and every script it calls exists in `package.json`.
- [x] 7.2 Create `.github/workflows/release.yml`: push to `main`, `changesets/action@v2` with `publish-script`, `id-token: write`, and the npm token configured only when the `NPM_TOKEN` secret is set. Verify the YAML parses and record in `AGENTS.md` that the workflow is unverified until the first push.
- [x] 7.3 Create `.github/dependabot.yml` for the npm and GitHub Actions ecosystems. Verify the YAML parses.
- [x] 7.4 Document CI and releases in `CONTRIBUTING.md`. Verify the documented local command matches the one the workflow runs.

## 8. Community files

- [x] 8.1 Create `LICENSE` (MIT), `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/bug_report.yml`, `.github/ISSUE_TEMPLATE/config.yml`, and `.github/pull_request_template.md`. Verify every relative link in them resolves to an existing file.
- [x] 8.2 Complete `README.md` and `CONTRIBUTING.md`. Verify every command in both runs as written and every relative link resolves.
- [x] 8.3 Finalize `AGENTS.md` and record the verified stack facts in `openspec/config.yaml`. Verify every command named in `AGENTS.md` runs as written.

## 9. Final verification

- [x] 9.1 Pack into a scratch directory with `pnpm pack --pack-destination`. Verify `tar -tzf` lists only `dist/` files, `package.json`, `LICENSE`, and `README.md`.
- [x] 9.2 Run `pnpm check` from a clean state after `rm -rf dist coverage`. Verify it passes end to end.
- [x] 9.3 Confirm nothing was committed, tagged, pushed, or published: `git log` reports no commits, `git tag` prints nothing, and `git status --short` shows no staged files. Verify `openspec validate init-repo-scaffold --strict` passes.
