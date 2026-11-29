import { D, parseNonNegativeDecimal } from "./decimal";

/** "N/A" for unavailable, "$0.00" for zero, enough digits for tiny non-zero values. */
export function formatUsd(value: string | null): string {
  if (value === null) return "N/A";
  const d = parseNonNegativeDecimal(value);
  if (d === null) return "N/A";
  if (d.isZero()) return "$0.00";
  if (d.gte(1)) return `$${d.toDecimalPlaces(2).toFixed(2)}`;
  if (d.gte(0.01)) return `$${d.toDecimalPlaces(4).toFixed()}`;
  return `$${d.toSignificantDigits(3).toFixed()}`;
}

export function formatPerMillion(value: string | null): string {
  return value === null ? "N/A" : `${formatUsd(value)} / 1M`;
}

export function formatTokens(n: number | null): string {
  return n === null ? "N/A" : new Intl.NumberFormat("en-US").format(n);
}

export function formatPercent(p: number | null): string {
  if (p === null) return "N/A";
  return `${new D(p).toDecimalPlaces(p < 10 ? 2 : 1).toFixed()}%`;
}
