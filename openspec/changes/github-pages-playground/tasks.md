# Tasks

## 1. Pages build and deployment wiring

- [x] 1.1 Update `vite.playground.config.ts` to build both HTML entries with the `/trading-chart/` production base while preserving the local dev server, and change `playground/mobile.html` to use a relative link back to desktop; run `pnpm exec vite build --config vite.playground.config.ts --base /trading-chart/` and verify `playground/dist/index.html`, `mobile.html` and asset URLs.
- [x] 1.2 Add `.github/workflows/deploy-playground.yml` for pushes to `main` and manual dispatch, deploying `playground/dist` through GitHub Pages artifact/deploy actions; add desktop/mobile online-demo URLs to `docs/development.md` and verify formatting/YAML structure.

## 2. Prepublication verification

- [x] 2.1 Run `pnpm check`, `pnpm exec openspec validate "github-pages-playground" --strict` and `git diff --check` before publishing.

## 3. GitHub publication and verification

- [ ] 3.1 Confirm `shiye515/trading-chart` exists or create it as a public repository, configure `origin`, push `main`, and verify the Pages deployment workflow succeeds for the pushed commit.
- [ ] 3.2 Verify `https://shiye515.github.io/trading-chart/` and `/mobile.html` return the built demo and that each page's assets load from the project-site base path; rerun `pnpm check` and `git diff --check` as the final verification.

## Workflow follow-up

- Archive `github-pages-playground` after the Pages workflow and online demo have been verified.
