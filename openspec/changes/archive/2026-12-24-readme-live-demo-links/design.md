# Design

## Context

See proposal.md. The README already groups documentation links under `## Documentation`; the desktop and mobile demo URLs are documented in `docs/development.md` and are live on GitHub Pages.

## Goals / Non-Goals

**Goals:** Make the existing live desktop and mobile demo pages discoverable from the README documentation directory.

**Non-Goals:** Change the demo deployment, page content, documentation taxonomy or package behavior.

## Decisions

### Add both demo links near the documentation directory

Add a small **Online demos** subsection near the top of `## Documentation` with direct desktop and mobile links. This keeps both try-it-now destinations visible without adding another usage example or changing the minimal React call.

The repository's GitHub Pages project URL is fixed as `https://shiye515.github.io/trading-chart/`; the mobile entry is its `mobile.html` path. These URLs were already used in `docs/development.md` and will be checked before commit.

### Treat this as documentation only

Do not alter package code or changesets. The change declares `skip_specs: true`; OpenSpec tracks the README addition and its validation/archival workflow.

## Risks / Trade-offs

- [A stale Pages URL would make the new entry unhelpful] → Confirm both existing endpoints return HTTP 200 before publishing the README edit.

## Migration Plan

No migration. Add the links to README, validate them and push the documentation-only change.
