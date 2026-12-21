# Design

## Context

See `proposal.md` and the ROC delta. Built-in indicators share one numeric period input, time-aligned points and separate-pane rendering. The existing renderer supports automatic signed scales and can draw a reference line without changing the public indicator API.

## Goals / Non-Goals

**Goals:**

- Add a period-12 `roc` built-in with one line in a separate pane.
- Calculate the percentage change from the close exactly `period` bars earlier.
- Keep finite positive and negative values unbounded and mark zero.
- Leave a value blank when either close is invalid or the reference close is zero.

**Non-Goals:**

- Log returns, smoothing, alternate source inputs or trading signals.
- Public exports/props or changes to other studies.

## Decisions

1. **Use simple percent change.** Compute `100 * (currentClose - referenceClose) / referenceClose`. Simple percent change was selected over log return because it provides a familiar price-relative value and does not require positive prices.

2. **Use only the current and lagged closes.** Intermediate bars do not enter the formula, so an invalid bar between the pair does not invalidate the current output. Invalid current/reference values do. Requiring every intervening bar to be valid was rejected as unnecessary.

3. **Treat zero reference as null.** A zero base cannot define a finite percentage change; emit null. A current close of zero with a nonzero base is valid and yields -100%.

4. **Keep ROC unbounded and anchor the pane scale at zero.** Extend the auto range to include zero and draw a subdued dashed baseline. Clipping values was rejected because it hides actual changes.

5. **Reuse the built-in numeric-input and line-plot pipeline.** No new type, package export or dependency is needed. Picker, legend, templates and layout persistence remain shared behavior.

No scratch consumer project was used. Unit tests, root tests, Playground and package checks will validate the implementation and distribution.

## Risks / Trade-offs

- [Risk] A reference close near zero can yield a large finite percentage. → Preserve the result and allow auto-scaling; do not clamp.
- [Risk] Zero reference closes cause division by zero. → Return null and test this explicitly.
- [Trade-off] ROC is unsmoothed. → Leave smoothing to a future separate study or configuration change.

## Migration Plan

Register the definition, add calculator/renderer/root tests, update README and minor changeset, then validate Playground, specs and package.
