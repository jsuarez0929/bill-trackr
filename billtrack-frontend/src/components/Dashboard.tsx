import React, { useMemo } from 'react';
import {
  Receipt, CheckCircle, Clock, TrendingDown, CreditCard, Landmark,
  Calendar, ArrowRight, AlertTriangle, DollarSign, Plus,
} from 'lucide-react';
import { Bill, Budget, Debt } from '../types';
import { cn, getCategoryStyles, formatDueDate } from '../utils';

interface DashboardProps {
  bills: Bill[];
  budgets: Budget[];
  debts: Debt[];
  onAddBill: () => void;
  onSelectBill: (bill: Bill) => void;
  onTogglePaid: (id: string) => void;
  onGoToTracking: () => void;
  onGoToDebt: () => void;
}

const BUDGET_COLORS = ['#cb0c9f', '#17ad37', '#21d4fd', '#ffde03', '#344767', '#82d616', '#ea0606'];

export const Dashboard: React.FC<DashboardProps> = ({
  bills,
  budgets,
  debts,
  onAddBill,
  onSelectBill,
  onTogglePaid,
  onGoToTracking,
  onGoToDebt,
}) => {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  // ── Summary Stats ──────────────────────────────────────────────────────────
  const totalBills = bills.reduce((acc, b) => acc + b.amount, 0);
  const paidAmount = bills.filter(b => b.isPaid).reduce((acc, b) => acc + b.amount, 0);
  const remainingAmount = bills.filter(b => !b.isPaid).reduce((acc, b) => acc + b.amount, 0);
  const totalDebt = debts.reduce((acc, d) => acc + d.balance, 0);

  // ── Bills Due Soon (next 5 unpaid sorted by due date) ─────────────────────
  const billsDueSoon = useMemo(() => {
    return bills
      .filter(b => !b.isPaid && b.dueDate !== 'n/a')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);
  }, [bills]);

  const getDaysUntilDue = (dueDate: string): number => {
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    return Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const getUrgencyConfig = (days: number) => {
    if (days < 0)  return { label: `${Math.abs(days)}d overdue`, labelClass: 'text-danger-gradient-from', dotClass: 'bg-danger-gradient-from', rowClass: 'border-l-2 border-red-400' };
    if (days === 0) return { label: 'Due today',               labelClass: 'text-danger-gradient-from', dotClass: 'bg-danger-gradient-from', rowClass: 'border-l-2 border-red-400' };
    if (days <= 3)  return { label: `${days}d left`,           labelClass: 'text-orange-500',           dotClass: 'bg-orange-400',           rowClass: 'border-l-2 border-orange-400' };
    if (days <= 7)  return { label: `${days}d left`,           labelClass: 'text-yellow-600 dark:text-yellow-400', dotClass: 'bg-yellow-400', rowClass: '' };
    return           { label: `${days}d left`,                 labelClass: 'text-soft-text',             dotClass: 'bg-gray-300',             rowClass: '' };
  };

  // ── This Month's Snapshot ─────────────────────────────────────────────────
  const paidCount = bills.filter(b => b.isPaid).length;
  const totalCount = bills.length;
  const paidPercent = totalCount > 0 ? (paidCount / totalCount) * 100 : 0;

  const nextDueBill = useMemo(() => {
    return bills
      .filter(b => !b.isPaid && b.dueDate !== 'n/a')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null;
  }, [bills]);

  // ── Debt Breakdown ────────────────────────────────────────────────────────
  const creditCardDebt = debts.filter(d => d.type === 'credit_card').reduce((acc, d) => acc + d.balance, 0);
  const loanDebt = debts.filter(d => d.type === 'loan').reduce((acc, d) => acc + d.balance, 0);

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-2xl font-bold text-soft-dark">Welcome Back</h3>
          <p className="text-xs font-semibold text-soft-text uppercase">Check your financial health today</p>
        </div>
        <button onClick={onAddBill} className="soft-button">
          <span className="flex items-center gap-1.5"><Plus size={13} /> Add Bill</span>
        </button>
      </div>

      {/* ── 4-Card Summary Strip ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          icon={<Receipt size={20} />}
          iconBg="bg-gradient-to-br from-soft-dark to-gray-700"
          label="Total Bills"
          value={`$${totalBills.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
        />
        <SummaryCard
          icon={<CheckCircle size={20} />}
          iconBg="bg-gradient-to-br from-success-gradient-from to-success-gradient-to"
          label="Paid"
          value={`$${paidAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          valueClass="text-success-gradient-from"
        />
        <SummaryCard
          icon={<Clock size={20} />}
          iconBg="bg-gradient-to-br from-danger-gradient-from to-danger-gradient-to"
          label="Remaining"
          value={`$${remainingAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          valueClass="text-danger-gradient-from"
        />
        <SummaryCard
          icon={<TrendingDown size={20} />}
          iconBg="bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to"
          label="Total Debt"
          value={`$${totalDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          valueClass="text-primary-gradient-from"
          onClick={onGoToDebt}
          clickable
        />
      </div>

      {/* ── Main Grid ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">

          {/* Bills Due Soon */}
          <div className="soft-card p-6">
            <div className="flex items-center justify-between mb-5">
              <h6 className="text-soft-dark font-bold text-sm uppercase">Bills Due Soon</h6>
              {billsDueSoon.some(b => getDaysUntilDue(b.dueDate) <= 3) && (
                <span className="flex items-center gap-1 text-[10px] font-bold text-orange-500 uppercase">
                  <AlertTriangle size={11} /> Attention needed
                </span>
              )}
            </div>

            {billsDueSoon.length === 0 ? (
              <div className="py-8 flex flex-col items-center justify-center text-center space-y-2">
                <CheckCircle size={28} className="text-success-gradient-from opacity-60" />
                <p className="text-sm font-bold text-soft-dark">All caught up!</p>
                <p className="text-xs text-soft-text">No unpaid bills at this time</p>
              </div>
            ) : (
              <div className="space-y-2">
                {billsDueSoon.map(bill => {
                  const days = getDaysUntilDue(bill.dueDate);
                  const { label, labelClass, dotClass, rowClass } = getUrgencyConfig(days);
                  return (
                    <div
                      key={bill.id}
                      onClick={() => onSelectBill(bill)}
                      className={cn(
                        'flex items-center gap-3 p-3 rounded-xl cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors pl-4',
                        rowClass
                      )}
                    >
                      {/* Paid toggle */}
                      <button
                        onClick={e => { e.stopPropagation(); onTogglePaid(bill.id); }}
                        className="flex-shrink-0 transition-all active:scale-90"
                      >
                        <div className="w-5 h-5 rounded border-2 border-gray-200 dark:border-gray-600" />
                      </button>

                      {/* Name + category */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-soft-dark truncate">{bill.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className={cn('soft-badge text-[9px]', getCategoryStyles(bill.category))}>
                            {bill.category}
                          </span>
                          <span className="text-[10px] text-soft-text flex items-center gap-0.5">
                            <Calendar size={9} /> {formatDueDate(bill.dueDate)}
                          </span>
                        </div>
                      </div>

                      {/* Amount + urgency */}
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-soft-dark">${bill.amount.toFixed(2)}</p>
                        <p className={cn('text-[10px] font-bold flex items-center justify-end gap-1', labelClass)}>
                          <span className={cn('w-1.5 h-1.5 rounded-full', dotClass)} />
                          {label}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* This Month's Snapshot */}
          <div className="soft-card p-6">
            <div className="flex items-center justify-between mb-5">
              <h6 className="text-soft-dark font-bold text-sm uppercase">This Month's Snapshot</h6>
              <button
                onClick={onGoToTracking}
                className="flex items-center gap-1 text-[10px] font-bold text-primary-gradient-from hover:underline uppercase tracking-tight"
              >
                Go to Tracking <ArrowRight size={11} />
              </button>
            </div>

            {totalCount === 0 ? (
              <p className="text-sm text-soft-text text-center py-6">No bills added yet.</p>
            ) : (
              <div className="space-y-5">
                {/* Progress bar */}
                <div>
                  <div className="flex justify-between text-[10px] font-bold uppercase text-soft-text mb-2">
                    <span>{paidCount} of {totalCount} paid</span>
                    <span>{paidPercent.toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${paidPercent}%`,
                        background: 'linear-gradient(90deg, #82d616, #17ad37)',
                      }}
                    />
                  </div>
                </div>

                {/* Amount breakdown */}
                <div className="grid grid-cols-3 gap-3">
                  <SnapStat label="Total" value={`$${totalBills.toFixed(2)}`} />
                  <SnapStat label="Paid" value={`$${paidAmount.toFixed(2)}`} valueClass="text-success-gradient-from" />
                  <SnapStat label="Remaining" value={`$${remainingAmount.toFixed(2)}`} valueClass="text-danger-gradient-from" />
                </div>

                {/* Next due bill */}
                {nextDueBill && (
                  <div
                    onClick={() => onSelectBill(nextDueBill)}
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <div>
                      <p className="text-[10px] font-bold uppercase text-soft-text mb-0.5">Next Due</p>
                      <p className="text-sm font-bold text-soft-dark">{nextDueBill.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-soft-dark">${nextDueBill.amount.toFixed(2)}</p>
                      <p className="text-[10px] text-soft-text font-semibold flex items-center justify-end gap-1">
                        <Calendar size={9} /> {formatDueDate(nextDueBill.dueDate)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">

          {/* Total Debt Banner */}
          <div
            className="soft-card p-6 bg-gradient-to-br from-soft-dark to-gray-800 text-white cursor-pointer hover:opacity-95 transition-opacity"
            onClick={onGoToDebt}
          >
            <div className="flex items-center justify-between mb-1">
              <h6 className="text-white font-bold text-xs uppercase opacity-70">Total Debt</h6>
              <TrendingDown size={16} className="text-white/50" />
            </div>
            <p className="text-3xl font-black mb-4">
              ${totalDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-white/70 uppercase">
                  <CreditCard size={11} /> Credit Cards
                </span>
                <span className="text-xs font-bold text-white">
                  ${creditCardDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-white/70 uppercase">
                  <Landmark size={11} /> Loans
                </span>
                <span className="text-xs font-bold text-white">
                  ${loanDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-white/50 uppercase">
              View details <ArrowRight size={10} />
            </div>
          </div>

          {/* Budget Progress */}
          {budgets.length > 0 && (
            <div className="soft-card p-6">
              <h6 className="text-soft-dark font-bold text-sm uppercase mb-5">Budget Progress</h6>
              <div className="space-y-4">
                {budgets.map((budget, idx) => {
                  const usage = budget.limit > 0 ? (budget.spent / budget.limit) * 100 : 0;
                  const isOver = usage > 100;
                  return (
                    <div key={budget.id}>
                      <div className="flex justify-between text-[10px] font-bold uppercase mb-1.5">
                        <span className="text-soft-dark truncate mr-2">{budget.category}</span>
                        <span className={cn(isOver ? 'text-danger-gradient-from' : 'text-soft-text')}>
                          {usage.toFixed(0)}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full transition-all duration-500 rounded-full"
                          style={{
                            width: `${Math.min(100, usage)}%`,
                            backgroundColor: isOver ? '#ea0606' : BUDGET_COLORS[idx % BUDGET_COLORS.length],
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-soft-text mt-1 opacity-70">
                        <span>${budget.spent.toLocaleString()}</span>
                        <span>${budget.limit.toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* No debt empty state */}
          {debts.length === 0 && (
            <div className="soft-card p-6 flex flex-col items-center text-center space-y-2">
              <DollarSign size={24} className="text-soft-text opacity-30" />
              <p className="text-xs font-bold text-soft-dark">No debts tracked</p>
              <button
                onClick={onGoToDebt}
                className="text-[10px] font-bold text-primary-gradient-from hover:underline uppercase"
              >
                Add a debt →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Sub-components ─────────────────────────────────────────────────────────────

function SummaryCard({
  icon,
  iconBg,
  label,
  value,
  valueClass,
  onClick,
  clickable,
}: {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  value: string;
  valueClass?: string;
  onClick?: () => void;
  clickable?: boolean;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'soft-card p-4 flex items-center gap-4',
        clickable && 'cursor-pointer hover:shadow-2xl transition-shadow'
      )}
    >
      <div className={cn('soft-icon-box', iconBg)}>{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase text-soft-text">{label}</p>
        <h5 className={cn('text-lg font-bold text-soft-dark truncate', valueClass)}>{value}</h5>
      </div>
    </div>
  );
}

function SnapStat({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-center">
      <p className="text-[9px] font-bold uppercase text-soft-text mb-1">{label}</p>
      <p className={cn('text-sm font-bold text-soft-dark', valueClass)}>{value}</p>
    </div>
  );
}
