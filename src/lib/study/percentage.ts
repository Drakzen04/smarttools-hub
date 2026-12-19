/**
 * Percentage calculations (Percentage Calculator tool).
 * Every mode returns the result AND the human-readable steps, and all
 * edge cases (division by zero, invalid ranges) are handled explicitly.
 */

export type PercentageMode =
  | 'of' // X % of N
  | 'between' // A is what % of B
  | 'increase' // percentage increase from A to B
  | 'decrease' // percentage decrease from A to B
  | 'change'; // variation between two values (signed)

export interface CalcResult {
  /** Numeric result; null when not computable. */
  value: number | null;
  /** Step-by-step explanation shown to the user. */
  steps: string[];
  /** Short error key when the computation is impossible. */
  error?: 'divide-by-zero' | 'invalid-input';
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10000) / 10000);
}

/** Computes X% of N. */
export function percentOf(x: number, n: number): CalcResult {
  if (!Number.isFinite(x) || !Number.isFinite(n)) {
    return {value: null, steps: [], error: 'invalid-input'};
  }
  const value = (x / 100) * n;
  return {
    value,
    steps: [`${fmt(x)} % of ${fmt(n)} = ${fmt(x)} ÷ 100 × ${fmt(n)} = ${fmt(value)}`]
  };
}

/** A is what percentage of B? */
export function percentBetween(a: number, b: number): CalcResult {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return {value: null, steps: [], error: 'invalid-input'};
  }
  if (b === 0) {
    return {value: null, steps: [], error: 'divide-by-zero'};
  }
  const value = (a / b) * 100;
  return {
    value,
    steps: [`${fmt(a)} ÷ ${fmt(b)} = ${fmt(a / b)}`, `${fmt(a / b)} × 100 = ${fmt(value)} %`]
  };
}

/** Percentage increase from A to B. */
export function percentIncrease(a: number, b: number): CalcResult {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return {value: null, steps: [], error: 'invalid-input'};
  }
  if (a === 0) {
    return {value: null, steps: [], error: 'divide-by-zero'};
  }
  const value = ((b - a) / Math.abs(a)) * 100;
  return {
    value,
    steps: [
      `(${fmt(b)} − ${fmt(a)}) = ${fmt(b - a)}`,
      `${fmt(b - a)} ÷ ${fmt(Math.abs(a))} × 100 = ${fmt(value)} %`
    ]
  };
}

/** Percentage decrease from A to B. */
export function percentDecrease(a: number, b: number): CalcResult {
  const result = percentIncrease(a, b);
  if (result.error) return result;
  return {...result, value: result.value === null ? null : -result.value};
}

/** Signed variation between two values (B - A) relative to A. */
export function percentChange(a: number, b: number): CalcResult {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return {value: null, steps: [], error: 'invalid-input'};
  }
  if (a === 0) {
    return {value: null, steps: [], error: 'divide-by-zero'};
  }
  const diff = b - a;
  const value = (diff / Math.abs(a)) * 100;
  return {
    value,
    steps: [
      `${fmt(b)} − ${fmt(a)} = ${fmt(diff)}`,
      `${fmt(diff)} ÷ ${fmt(Math.abs(a))} × 100 = ${fmt(value)} %`,
      value >= 0 ? 'Positive variation: an increase.' : 'Negative variation: a decrease.'
    ]
  };
}
