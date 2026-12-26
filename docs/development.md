# Development

```sh
pnpm install
pnpm check
```

`pnpm check` is the quality gate: lint, format check, typecheck, unit tests
with coverage, build, tests against the built package, and package manifest
checks, in that order. CI runs exactly this command on Node 22, 24, and 26.

To see the chart live, run the dev-only playground (it is not part of the
published package):

```sh
pnpm playground
```

Try the [demo navigation](https://shiye515.github.io/trading-chart/), the
[minimal chart](https://shiye515.github.io/trading-chart/minimal.html), the
[full PC playground](https://shiye515.github.io/trading-chart/pc/), or the
[mobile debug page](https://shiye515.github.io/trading-chart/mobile.html).

Use its **Demo data** selector to switch between the offline 24x7 feed, a
sample New York regular session, and static bars when checking timezone or
session behavior. Append `?scroll-test` to the PC playground URL to place the
chart in a shorter host with page content below it for checking touch scrolling
outside the plot.

## License

[MIT](../LICENSE)
