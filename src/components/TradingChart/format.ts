/** Typographic minus sign, so negative values match the rest of the UI. */
const MINUS = '\u2212'

/** Placeholder for a value that does not exist, e.g. a change on the first bar. */
export const NO_VALUE = '\u2205'

/**
 * Formats a price-like value with two decimals; values below one keep four
 * significant digits instead, e.g. `0.001230`.
 */
export function formatValue(value: number): string {
  if (!Number.isFinite(value)) return NO_VALUE
  const magnitude = value === 0 ? 0 : Math.floor(Math.log10(Math.abs(value)))
  const decimals = magnitude >= 0 ? 2 : Math.min(8, 3 - magnitude)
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

const signed = (value: number): string =>
  `${value < 0 ? MINUS : '+'}${Math.abs(value).toFixed(2)}`

/** Formats a change and its percentage with explicit signs, e.g. `+1.04 (+0.30%)`. */
export function formatChange(change: number, percent: number): string {
  if (!Number.isFinite(change) || !Number.isFinite(percent)) return NO_VALUE
  return `${signed(change)} (${signed(percent)}%)`
}
