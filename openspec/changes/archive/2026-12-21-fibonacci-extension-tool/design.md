# Design

## Context

See `proposal.md` and the component delta. Fibonacci retracement stores two anchors and per-level settings. The drawing tool state and renderer already support multi-anchor preview, while a one-click toolbar control is used for retracement.

## Goals / Non-Goals

**Goals:**

- Add `fibonacciExtension` with three anchors: impulse start, impulse end and pullback.
- Project fixed target ratios from the pullback price, in the impulse direction, through the plot's visible right edge.
- Support previews, all three edit handles, body movement, layout, history and symbol cleanup.

**Non-Goals:**

- Custom ratios or per-object level settings in the first implementation.
- Replacing Fibonacci retracement or changing its editor/default levels.
- Automatic swing/pivot detection.

## Decisions

1. **Use three UTC/raw-price anchors.** The first two determine the impulse and the third the pullback origin. A mutable config object was rejected because direction and projection can be derived from anchors.

2. **Use fixed ratios 0, 0.618, 1, 1.618 and 2.618.** For linear/affine scales, target is `pullback + (impulseEnd - impulseStart) * ratio`. For log scale, use the same arithmetic in log price coordinates: `pullback * exp((log(end)-log(start))*ratio)` and skip non-positive inputs. This keeps the extension aligned with the active scale. Reusing retracement's interpolation endpoints was rejected because extension targets start at the third anchor and continue beyond the impulse.

3. **Extend horizontal levels from the pullback anchor to the visible right edge.** Each level's price uses the shared helper and each line starts at anchor 3's x coordinate. A bounded rectangle was rejected because target levels are forward projections, not a channel.

4. **Add a direct Fibonacci Extension toolbar control.** Keep the existing Fibonacci retracement button and settings editor untouched; add a neighboring button with its own icon. Combining both in a menu was rejected to avoid changing the current retracement entry behavior.

5. **Reuse generic three-anchor editing and persistence.** The drawing uses three standard anchors; history and layout serialize those anchors, and the object remains independently selectable. It does not use `fibLevels`, which remains exclusive to Fibonacci retracement.

No isolated consumer sample project is required. Pure math, renderer, layout, root interaction and local Playground tests will verify behavior; the full package test suite checks the build.

## Risks / Trade-offs

- [Risk] Log-scale target calculation is invalid when any anchor is non-positive. → Skip invalid projected levels without breaking other drawings.
- [Risk] Third-click preview may be mistaken for a completed retracement. → Label the toolbar control **Trend-Based Fib Extension** and present it alongside, not in place of, retracement.
- [Trade-off] Fixed ratios cannot represent every strategy. → Keep the default set stable and add customization only in a later change.

## Migration Plan

Add type/layout handling, calculation helper, renderer/hit testing, direct toolbar entry, three-click interaction, tests, README and a minor changeset. Existing layouts need no migration.
