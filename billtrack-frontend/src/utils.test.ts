/**
 * Tests for billtrack-frontend/src/utils.ts
 *
 * Functions covered
 * -----------------
 * cn                    — clsx + tailwind-merge helper
 * getCategoryStyles     — maps category string to Tailwind class
 * formatDueDate         — converts ISO date string to ordinal day (e.g. "15th")
 * calculateAmortization — generates fixed-rate amortization schedule
 */

import { describe, it, expect } from 'vitest';
import {
  cn,
  getCategoryStyles,
  formatDueDate,
  calculateAmortization,
  type AmortizationRow,
} from './utils';


// ── cn ────────────────────────────────────────────────────────────────────────

describe('cn', () => {
  it('returns a single class string unchanged', () => {
    expect(cn('foo')).toBe('foo');
  });

  it('merges multiple class strings', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('filters out falsy values', () => {
    expect(cn('foo', false, null, undefined, 'bar')).toBe('foo bar');
  });

  it('handles conditional object syntax', () => {
    expect(cn({ foo: true, bar: false })).toBe('foo');
  });

  it('resolves tailwind conflicts — last one wins', () => {
    // tailwind-merge should prefer the later padding utility
    const result = cn('p-2', 'p-4');
    expect(result).toBe('p-4');
  });

  it('returns an empty string when given no truthy inputs', () => {
    expect(cn(false, null, undefined)).toBe('');
  });

  it('handles array inputs', () => {
    expect(cn(['foo', 'bar'])).toBe('foo bar');
  });

  it('handles nested arrays and conditions', () => {
    expect(cn(['foo', { bar: true }])).toBe('foo bar');
  });
});


// ── getCategoryStyles ─────────────────────────────────────────────────────────

describe('getCategoryStyles', () => {
  // Direct keyword matches
  // The function checks cat.includes('<keyword>') in this order:
  // utility → home → subscription → car → mortgage → loan → credit → pet → misc
  it('matches "utility" keyword', () => {
    // 'Electric utility' lowercased contains 'utility'
    expect(getCategoryStyles('Electric utility')).toBe('bg-cat-utility');
  });

  it('matches "home" keyword', () => {
    expect(getCategoryStyles('Home Insurance')).toBe('bg-cat-home');
  });

  it('matches "subscription" keyword', () => {
    expect(getCategoryStyles('Subscriptions')).toBe('bg-cat-subscription');
  });

  it('matches "car" keyword', () => {
    expect(getCategoryStyles('Car Payment')).toBe('bg-cat-car');
  });

  it('matches "mortgage" keyword', () => {
    expect(getCategoryStyles('Mortgage')).toBe('bg-cat-mortgage');
  });

  it('matches "loan" keyword', () => {
    expect(getCategoryStyles('Student Loan')).toBe('bg-cat-loan');
  });

  it('matches "credit" keyword — using input that does not also match "car"', () => {
    // 'credit' comes after 'car' in the check order, so the input must not
    // contain 'car'. 'Credit' alone works fine.
    expect(getCategoryStyles('Credit')).toBe('bg-cat-credit');
  });

  it('matches "pet" keyword — using input that does not also match "car"', () => {
    // 'Pet' alone contains 'pet' and not 'car', so it routes to bg-cat-pet
    expect(getCategoryStyles('Pet')).toBe('bg-cat-pet');
  });

  // Case insensitivity
  it('is case-insensitive: "UTILITY" maps to bg-cat-utility', () => {
    expect(getCategoryStyles('UTILITY')).toBe('bg-cat-utility');
  });

  it('is case-insensitive for mixed case "Credit"', () => {
    expect(getCategoryStyles('Credit')).toBe('bg-cat-credit');
  });

  // Priority: "car" is checked before "credit", so "Credit Card" → bg-cat-car
  it('"Credit Card" matches "car" before "credit" due to check order', () => {
    expect(getCategoryStyles('Credit Card')).toBe('bg-cat-car');
  });

  // "Pet Care" lowercased is "pet care" which contains "car" → bg-cat-car
  it('"Pet Care" matches "car" before "pet" due to check order', () => {
    expect(getCategoryStyles('Pet Care')).toBe('bg-cat-car');
  });

  // Fallback
  it('returns bg-cat-misc for unknown category', () => {
    expect(getCategoryStyles('Entertainment')).toBe('bg-cat-misc');
  });

  it('returns bg-cat-misc for empty string', () => {
    expect(getCategoryStyles('')).toBe('bg-cat-misc');
  });

  it('returns bg-cat-misc for unrecognised single word', () => {
    expect(getCategoryStyles('Groceries')).toBe('bg-cat-misc');
  });

  // Partial substring matching
  it('matches partial keyword inside longer string', () => {
    expect(getCategoryStyles('monthly utility bill')).toBe('bg-cat-utility');
  });

  // Priority: utility is checked before home
  it('returns utility when both "utility" and "home" appear — utility checked first', () => {
    expect(getCategoryStyles('home utility')).toBe('bg-cat-utility');
  });
});


// ── formatDueDate ─────────────────────────────────────────────────────────────

describe('formatDueDate', () => {
  // n/a pass-through
  it('returns "n/a" for the literal string "n/a"', () => {
    expect(formatDueDate('n/a')).toBe('n/a');
  });

  it('returns "n/a" for an empty string', () => {
    expect(formatDueDate('')).toBe('n/a');
  });

  // Ordinal suffixes
  it('formats the 1st with "st"', () => {
    expect(formatDueDate('2024-01-01')).toBe('1st');
  });

  it('formats the 2nd with "nd"', () => {
    expect(formatDueDate('2024-01-02')).toBe('2nd');
  });

  it('formats the 3rd with "rd"', () => {
    expect(formatDueDate('2024-01-03')).toBe('3rd');
  });

  it('formats the 4th with "th"', () => {
    expect(formatDueDate('2024-01-04')).toBe('4th');
  });

  it('formats the 11th with "th" (teen exception)', () => {
    expect(formatDueDate('2024-01-11')).toBe('11th');
  });

  it('formats the 12th with "th" (teen exception)', () => {
    expect(formatDueDate('2024-01-12')).toBe('12th');
  });

  it('formats the 13th with "th" (teen exception)', () => {
    expect(formatDueDate('2024-01-13')).toBe('13th');
  });

  it('formats the 21st with "st"', () => {
    expect(formatDueDate('2024-01-21')).toBe('21st');
  });

  it('formats the 22nd with "nd"', () => {
    expect(formatDueDate('2024-01-22')).toBe('22nd');
  });

  it('formats the 23rd with "rd"', () => {
    expect(formatDueDate('2024-01-23')).toBe('23rd');
  });

  it('formats the 15th with "th"', () => {
    expect(formatDueDate('2024-01-15')).toBe('15th');
  });

  it('formats the 20th with "th"', () => {
    expect(formatDueDate('2024-02-20')).toBe('20th');
  });

  it('formats the 31st with "st"', () => {
    expect(formatDueDate('2024-01-31')).toBe('31st');
  });

  // Non-parseable day — the function returns the original string when parseInt gives NaN
  it('returns original string when day segment is non-numeric', () => {
    expect(formatDueDate('2024-01-XX')).toBe('2024-01-XX');
  });
});


// ── calculateAmortization ─────────────────────────────────────────────────────

describe('calculateAmortization', () => {
  // Basic structure
  it('returns an array', () => {
    expect(Array.isArray(calculateAmortization(1000, 0.12, 100))).toBe(true);
  });

  it('first row has month === 1', () => {
    const rows = calculateAmortization(1000, 0.12, 100);
    expect(rows[0].month).toBe(1);
  });

  it('each row has the required keys', () => {
    const rows = calculateAmortization(1000, 0.12, 100);
    const keys: (keyof AmortizationRow)[] = [
      'month', 'payment', 'principal', 'interest', 'remainingBalance',
    ];
    for (const key of keys) {
      expect(rows[0]).toHaveProperty(key);
    }
  });

  it('month numbers are sequential starting at 1', () => {
    const rows = calculateAmortization(1000, 0.12, 100);
    rows.forEach((row, i) => expect(row.month).toBe(i + 1));
  });

  // Zero balance
  it('returns an empty array when balance is 0', () => {
    expect(calculateAmortization(0, 0.12, 100)).toEqual([]);
  });

  // Negative / zero balance
  it('returns an empty array when balance is negative', () => {
    expect(calculateAmortization(-100, 0.12, 100)).toEqual([]);
  });

  // Zero interest rate
  it('calculates correctly with zero interest rate', () => {
    const rows = calculateAmortization(1000, 0, 100);
    // With no interest every payment is pure principal
    expect(rows[0].interest).toBe(0);
    expect(rows[0].principal).toBe(100);
    expect(rows[0].remainingBalance).toBe(900);
    expect(rows).toHaveLength(10); // 1000 / 100 = 10 months
  });

  // Debt paid off before 360 months
  it('terminates when remaining balance reaches 0', () => {
    const rows = calculateAmortization(1000, 0, 100);
    const lastRow = rows[rows.length - 1];
    expect(lastRow.remainingBalance).toBe(0);
    // Should not have produced more rows after payoff
    expect(rows.length).toBeLessThanOrEqual(360);
  });

  // 360-row cap
  it('never produces more than 360 rows', () => {
    // Very small payment relative to balance to stress the cap
    const rows = calculateAmortization(1_000_000, 0.01, 1000);
    expect(rows.length).toBeLessThanOrEqual(360);
  });

  // Last payment is not more than remaining balance + interest
  it('last payment does not exceed remaining balance + interest', () => {
    const rows = calculateAmortization(1000, 0, 300);
    // 1000 / 300 → payments of 300, 300, 300, then final ~100
    const lastRow = rows[rows.length - 1];
    expect(lastRow.payment).toBeLessThanOrEqual(300);
  });

  // Interest calculation: first month interest = balance * (annualRate/12)
  it('calculates first month interest correctly', () => {
    const balance = 1200;
    const annualRate = 0.12; // 1 % per month
    const rows = calculateAmortization(balance, annualRate, 200);
    const expectedInterest = parseFloat((balance * (annualRate / 12)).toFixed(2));
    expect(rows[0].interest).toBe(expectedInterest); // 12.00
  });

  // principal + interest === payment for each row
  it('principal + interest equals payment for every row', () => {
    const rows = calculateAmortization(5000, 0.18, 300);
    for (const row of rows) {
      expect(+(row.principal + row.interest).toFixed(2)).toBe(row.payment);
    }
  });

  // Remaining balance never goes below 0
  it('remaining balance is never negative', () => {
    const rows = calculateAmortization(999, 0.24, 500);
    for (const row of rows) {
      expect(row.remainingBalance).toBeGreaterThanOrEqual(0);
    }
  });

  // Remaining balance is decreasing (or flat at 0 on the last row)
  it('remaining balance is non-increasing across rows', () => {
    const rows = calculateAmortization(3000, 0.12, 200);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].remainingBalance).toBeLessThanOrEqual(rows[i - 1].remainingBalance);
    }
  });

  // Numeric precision: values are rounded to 2 decimal places
  it('rounds monetary values to 2 decimal places', () => {
    const rows = calculateAmortization(1000, 0.07, 150);
    for (const row of rows) {
      // Check no more than 2 decimal places
      const twoDP = (n: number) => Math.abs(n - +n.toFixed(2)) < Number.EPSILON;
      expect(twoDP(row.interest)).toBe(true);
      expect(twoDP(row.principal)).toBe(true);
      expect(twoDP(row.payment)).toBe(true);
      expect(twoDP(row.remainingBalance)).toBe(true);
    }
  });
});
