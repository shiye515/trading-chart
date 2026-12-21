/** Typographic minus sign, so negative values match the rest of the UI. */
const MINUS = '\u2212'

const isValidPrecision = (precision: number | undefined): precision is number =>
  Number.isInteger(precision) &&
  precision !== undefined &&
  precision >= 0 &&
  precision <= 10

/** Placeholder for a value that does not exist, e.g. a change on the first bar. */
export const NO_VALUE = '\u2205'

/** Decimal places needed to represent one symbol tick, when it fits 0–10 digits. */
export function pricePrecisionFromTickSize(
  minMove: number,
  priceScale: number,
): number | null {
  if (
    !Number.isInteger(minMove) ||
    minMove <= 0 ||
    !Number.isInteger(priceScale) ||
    priceScale <= 0
  )
    return null
  const tickSize = minMove / priceScale
  if (!Number.isFinite(tickSize) || tickSize <= 0) return null
  for (let decimals = 0; decimals <= 10; decimals++) {
    const scaled = tickSize * 10 ** decimals
    if (!Number.isFinite(scaled)) return null
    const rounded = Math.round(scaled)
    const tolerance = Number.EPSILON * Math.max(1, Math.abs(scaled)) * 8
    if (Math.abs(scaled - rounded) <= tolerance) return decimals
  }
  return null
}

/**
 * Formats a price-like value with two decimals; values below one keep four
 * significant digits instead, e.g. `0.001230`.
 */
export function formatValue(value: number, precision?: number): string {
  if (!Number.isFinite(value)) return NO_VALUE
  const magnitude = value === 0 ? 0 : Math.floor(Math.log10(Math.abs(value)))
  const decimals = isValidPrecision(precision)
    ? precision
    : magnitude >= 0
      ? 2
      : Math.min(8, 3 - magnitude)
  return value.toFixed(decimals).replace('-', MINUS)
}

/** Formats large numbers compactly: 118230 becomes `118.23K`. */
export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return NO_VALUE
  const abs = Math.abs(value)
  const sign = value < 0 ? MINUS : ''
  if (abs < 1000) return `${sign}${Math.round(abs)}`
  const [scale, suffix] =
    abs < 1e6 ? [1e3, 'K'] : abs < 1e9 ? [1e6, 'M'] : [1e9, 'B']
  return `${sign}${(abs / scale).toFixed(2)}${suffix}`
}

const signed = (value: number, precision = 2): string =>
  `${value < 0 ? MINUS : '+'}${Math.abs(value).toFixed(precision)}`

/** Formats a change and its percentage with explicit signs, e.g. `+1.04 (+0.30%)`. */
export function formatChange(
  change: number,
  percent: number,
  precision?: number,
): string {
  if (!Number.isFinite(change) || !Number.isFinite(percent)) return NO_VALUE
  return `${signed(change, isValidPrecision(precision) ? precision : 2)} (${signed(percent)}%)`
}
