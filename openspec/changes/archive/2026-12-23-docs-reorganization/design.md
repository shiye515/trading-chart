# Design

## Context

See proposal.md. `README.md` currently contains installation, React usage, chart props/events, multi-chart grids, Datafeeds, sessions, styles, indicators, drawings, exporting and development guidance in one 1,247-line file. The package root exports a single library API through `src/index.ts`; this change only reorganizes Markdown files.

## Goals / Non-Goals

**Goals:** Make each guide independently scannable, keep a short README directory, and retain the current documentation's supported-feature details and examples.

**Non-Goals:** Build a documentation site or add API behavior, generated reference docs, new package tools, or unsupported chart capabilities.

## Decisions

### Organize by reader task and feature area

Create separate guides for getting started, chart API, multi-chart, datafeeds, chart configuration, indicators, drawings, measurement tools, chart interactions, layouts/exports and development. This follows the broad navigation pattern in TradingView's public documentation map (getting started, UI/API, datafeed, customization, indicators/drawings and mobile) while keeping only this package's actual APIs and behaviors. A single long guide with anchored links was rejected because it would keep the current scanning problem; one file per every individual control was rejected because related usage would become fragmented.

### Move existing prose and keep the public entry short

Use the current README as the source for the detailed descriptions and code samples, then adjust heading levels and relative links for their new locations. The root README keeps the package name, one minimal `TradingChart` example and a categorized link directory. Installation requirements, setup and development commands move to Getting Started and Development. No API descriptions are removed; obsolete details are corrected only when the source implementation contradicts them.

### Verify locally without adding documentation tooling

Check every local Markdown link against the new files, run Prettier, and run the existing project quality gate. No scratch project is needed because no behavior or runtime code changes; the docs will be checked against `src/index.ts`, component props and the current OpenSpec requirements.

## Risks / Trade-offs

- [A large move can drop or duplicate sections] → Map each original heading to exactly one destination file and check the final heading inventory against the original README.
- [Moving examples can break relative links] → Validate all local Markdown targets and the README's docs-directory links after the move.
- [Some descriptions may drift from the growing API] → Keep existing details as source material and verify references to public types/options against `src/index.ts` and current implementation.

## Migration Plan

No package or source migration. Replace README's detailed body with the compact entry point and add standalone guides under `docs/`. Git history retains the prior README and archived OpenSpec plan records the migration.
