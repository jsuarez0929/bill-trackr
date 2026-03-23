import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface AmortizationRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  remainingBalance: number;
}

/**
 * Compute an amortization schedule for a fixed-rate debt.
 * @param balance      Current outstanding balance
 * @param annualRate   APR as a decimal (e.g. 0.24 for 24%)
 * @param monthlyPayment Fixed monthly payment amount
 * @returns Array of up to 360 rows
 */
export function calculateAmortization(
  balance: number,
  annualRate: number,
  monthlyPayment: number
): AmortizationRow[] {
  const rows: AmortizationRow[] = [];
  const monthlyRate = annualRate / 12;
  let remaining = balance;

  for (let month = 1; month <= 360; month++) {
    if (remaining <= 0) break;
    const interest = +(remaining * monthlyRate).toFixed(2);
    const payment = Math.min(monthlyPayment, remaining + interest);
    const principal = +(payment - interest).toFixed(2);
    remaining = +(Math.max(0, remaining - principal)).toFixed(2);
    rows.push({ month, payment: +payment.toFixed(2), principal, interest, remainingBalance: remaining });
  }

  return rows;
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getCategoryStyles(category: string): string {
  const cat = category.toLowerCase();
  if (cat.includes('utility')) return 'bg-cat-utility';
  if (cat.includes('home')) return 'bg-cat-home';
  if (cat.includes('subscription')) return 'bg-cat-subscription';
  if (cat.includes('car')) return 'bg-cat-car';
  if (cat.includes('mortgage')) return 'bg-cat-mortgage';
  if (cat.includes('loan')) return 'bg-cat-loan';
  if (cat.includes('credit')) return 'bg-cat-credit';
  if (cat.includes('pet')) return 'bg-cat-pet';
  return 'bg-cat-misc';
}

export function formatDueDate(dateStr: string): string {
  if (!dateStr || dateStr === 'n/a') return 'n/a';
  const day = parseInt(dateStr.split('-')[2]);
  if (isNaN(day)) return dateStr;
  const j = day % 10, k = day % 100;
  if (j === 1 && k !== 11) return day + 'st';
  if (j === 2 && k !== 12) return day + 'nd';
  if (j === 3 && k !== 13) return day + 'rd';
  return day + 'th';
}
