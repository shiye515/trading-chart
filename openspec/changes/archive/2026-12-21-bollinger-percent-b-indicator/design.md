# Design

## Context

See `proposal.md` and the %B delta. The existing Bollinger Bands study uses a rolling close window, population standard deviation and configurable deviation multiplier; the pane renderer supports automatic axes and reference guides.

## Goals / Non-Goals

**Goals:**

- Add Bollinger %B with Length 20 and Deviation 2 defaults.
- Align each output to the end of a complete close window.
- Return 0.5 for zero-width bands and preserve values outside [0,1].
- Render references at 0 and 1 while expanding the scale for overshoot.

**Non-Goals:**

- Modify Bollinger Bands calculation or drawing.
- Add a signal line, alert or strategy.
- Clamp %B to the reference interval.

## Decisions

1. **Use population standard deviation.** Match the existing Bollinger Bands basis and width so the normalized output corresponds to the chart's bands; sample deviation was rejected as inconsistent.

2. **Calculate %B from the band edges.** Use `(close-lower)/(upper-lower)` instead of a simplified z-score expression, keeping the definition directly tied to plotted bands and guarding each intermediate. The output naturally ranges outside 0..1 and SHALL not be clamped.

3. **Define a neutral value for zero-width bands.** If upper equals lower, set %B to 0.5. Returning null would erase valid flat-market data; zero or one would imply a directional position.

4. **Use an autoscaled axis that contains both references.** Set the visible scale to include 0 and 1 plus every sample value. Fixed 0..1 was rejected because it would clip valid overshoot; pure autoscaling was rejected because references could disappear.

5. **Reset on invalid closes through rolling validity.** Any incomplete or non-finite window emits null; later complete windows recover independently.

No scratch consumer project was run. Formula, flat bands, overshoots, invalid windows, renderer, root, Playground and package checks verify behavior.

## Risks / Trade-offs

- [Risk] Zero width makes the ratio undefined. → Use neutral 0.5.
- [Risk] Extreme close values can overflow variance. → Check band and ratio intermediates for finiteness and return null.
- [Trade-off] Reference-inclusive autoscaling can compress ordinary values after large overshoots. → Keep this mathematically correct behavior and preserve visible references.

## Migration Plan

Register %B with tests and renderer behavior, document it and add a minor changeset, then verify Playground and the full package. Existing layouts need no migration.
