# Design

## Context

See `proposal.md` and the Keltner delta. Existing built-ins provide EMA, ATR and overlay line plots on the shared price scale. Keltner can compose these calculations without changing renderer architecture.

## Goals / Non-Goals

**Goals:**

- Add an overlay definition with EMA length 20, ATR length 10 and multiplier 2 defaults.
- Calculate center from EMA(close), then bands from center ± multiplier × Wilder ATR.
- Return aligned nulls whenever either center or ATR is not yet valid.

**Non-Goals:**

- Alternative center types, ATR smoothing, or price sources.
- Band fill, alerts or signals.
- Public API or dependency changes.

## Decisions

1. **Use EMA(close) as the center and True Range ATR as width.** Defaults are 20, 10 and 2. This standard modern Keltner configuration was chosen over an SMA basis or high/low center because the project already implements reusable EMA and Wilder ATR calculations.

2. **Reuse existing pure indicators.** Call the built-in EMA and ATR calculators with the configured periods and combine their aligned output arrays. Duplicating those formulas inside Keltner was rejected to avoid inconsistent warm-up and invalid-gap behavior.

3. **Require both input series to be finite.** Emit center/upper/lower together only when EMA and ATR are available at the same timestamp and the multiplier is finite positive. This prevents partial channel segments during warm-up or gaps.

4. **Keep three unfilled overlay lines.** Use shared price mapping and existing overlay line rendering. A shaded channel was rejected because plot definitions currently express lines and separate fill semantics would expand the renderer API.

5. **Clamp multiplier to a supported positive range.** UI range is 0.1–10 with a 0.1 step; invalid values fall back to 2. This protects the band calculation from non-positive or non-finite widths.

No scratch consumer project was used. Unit math, root settings/layout, Playground and package checks will verify the implementation.

## Risks / Trade-offs

- [Risk] EMA and ATR can have different warm-up boundaries. → Align by timestamp and require both before emitting any channel line.
- [Risk] Extreme finite values can overflow a band. → Emit null for all three values when any resulting line is non-finite.
- [Trade-off] The channel is not shaded. → Keep the established multi-line overlay API; fill can be introduced as a later rendering capability.

## Migration Plan

Register Keltner, add formula/overlay/root tests, update README and minor changeset, validate Playground and package. Existing layouts need no migration.
