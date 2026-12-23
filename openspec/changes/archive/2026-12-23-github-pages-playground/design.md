# Design

## Context

See proposal.md. The Playground uses Vite's `playground/` root and currently serves only one development entry; its React app imports the library directly from `src/`. GitHub Pages project sites serve files under `/trading-chart/`, so all generated assets and the mobile-to-desktop link must remain under that base path.

## Goals / Non-Goals

**Goals:** Build both Playground HTML entries as static assets and deploy them to the project's GitHub Pages site from GitHub Actions.

**Non-Goals:** Change local dev-server behavior, add a deployment dependency, publish the npm package, or place the Playground in the library's `dist/` output.

## Decisions

### Build the existing two HTML entries with a Pages base

Configure the Vite build inputs for `playground/index.html` and `playground/mobile.html`, preserving `playground/` as the build root. Pass `/trading-chart/` as the production `base` only in the Pages build; local development continues to use the root path. Build to `playground/dist` and upload that directory. Replacing the dev server with a separate static app was rejected because it would duplicate the chart setup and risk testing different code.

Use a relative desktop link from the mobile page so it resolves to the project root in both local `/mobile.html` and hosted `/trading-chart/mobile.html` contexts.

### Deploy through GitHub Pages Actions

On pushes to `main` and manual dispatch, Actions installs the locked dependencies, builds the Playground, uploads a Pages artifact, and deploys it with the official Pages actions. Use the standard `github-pages` environment plus `pages: write` and `id-token: write` permissions. A generated branch or third-party deployment action was rejected because artifact-based Pages deployment uses GitHub's built-in environment and OIDC permission flow.

### Verify the static artifact before publishing

Run the exact Vite build locally with the Pages base and confirm it produces both `index.html` and `mobile.html` with `/trading-chart/` asset URLs. The workflow cannot be executed locally; the actual deployment run will be checked in GitHub Actions after push. No scratch project was used because this change wires the existing Vite app into Pages rather than changing chart behavior.

## Risks / Trade-offs

- [A missing or incorrect base path can make assets resolve at the user-site root] → Build with the fixed project-site base and inspect both generated HTML files.
- [GitHub Pages may not yet be enabled for the repository] → Configure the repository Pages source for GitHub Actions after repository creation and verify the deployment environment.
- [A one-page build could omit the mobile route] → Build both HTML files as explicit Vite inputs and verify both are present in the artifact.

## Migration Plan

No migration. The development command remains unchanged. The first successful Actions deployment publishes the two HTML entry points; reverting the workflow and Vite build settings removes the hosted demo without affecting the library package.
