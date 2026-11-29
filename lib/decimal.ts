import Decimal from "decimal.js";

/** Isolated Decimal constructor: does not mutate global Decimal config. */
export const D = Decimal.clone({
  precision: 40,
  rounding: Decimal.ROUND_HALF_UP,
  toExpNeg: -80,
  toExpPos: 80,
});
export type Dec = InstanceType<typeof D>;

/**
 * Parse an upstream/user price. Returns null for anything that is not a plain
 * non-negative decimal (negative sentinels such as "-1", NaN, "", garbage).
 */
export function parseNonNegativeDecimal(value: unknown): Dec | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? new D(value) : null;
  }
  if (typeof value === "string") {
    const t = value.trim();
    if (!/^\d+(\.\d+)?([eE][+-]?\d+)?$/.test(t)) return null;
    return new D(t);
  }
  return null;
}

/** Plain (non-exponent) decimal string, no rounding. */
export function toPlain(d: Dec): string {
  return d.toFixed();
}

/** Plain decimal string with at least two fraction digits ("3" -> "3.00"). */
export function toMinTwoDecimals(d: Dec): string {
  const s = d.toFixed();
  const dot = s.indexOf(".");
  if (dot === -1) return `${s}.00`;
  const decimals = s.length - dot - 1;
  return decimals >= 2 ? s : s + "0".repeat(2 - decimals);
}
