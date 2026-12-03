/**
 * Number formatting for API values, which often arrive as decimal strings
 * (e.g. "12.833333"). Money lives in `formatPrice`.
 */

/** Whole count with thousands separators, e.g. 1,204. */
export const formatCount = (value: string | number | null | undefined): string =>
  new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(
    Math.round(Number(value) || 0)
  );

/**
 * Rounded decimal with separators and no trailing zeros,
 * e.g. formatDecimal("12.833333") -> "12.8", formatDecimal("4.000") -> "4".
 */
export const formatDecimal = (
  value: string | number | null | undefined,
  maxFractionDigits = 1
): string =>
  new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(Number(value) || 0);
