export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: string; // ISO string
  category: string;
  isPaid: boolean;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number;
}

export interface Debt {
  id: string;
  name: string;
  type: 'credit_card' | 'loan';
  balance: number;
  amount: number;       // monthly payment amount
  dueDate: string;      // ISO string
  interestRate: number; // APR as a decimal (e.g. 0.24 = 24%)
}

export interface MonthlyPeriod {
  id: string;
  year: number;
  month: number;        // 1–12
  status: 'open' | 'closed';
  closedAt: string | null;
}

export interface MonthlyBillEntry {
  id: string;
  periodId: string;
  billId: string | null; // null if the source bill was deleted
  name: string;
  amount: number;
  dueDate: string;
  category: string;
  isPaid: boolean;
}

export interface DebtPaymentHistory {
  id: string;
  debtId: string;
  paidAt: string;       // ISO date string
  amount: number;
}
