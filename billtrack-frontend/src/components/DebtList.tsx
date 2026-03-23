import React from 'react';
import { Debt } from '../types';
import { Calendar, ChevronRight, CreditCard, Landmark, Percent } from 'lucide-react';
import { cn, formatDueDate } from '../utils';

interface DebtListProps {
  debts: Debt[];
  onSelectDebt: (debt: Debt) => void;
}

function TypeBadge({ type }: { type: 'credit_card' | 'loan' }) {
  if (type === 'credit_card') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-tight bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
        <CreditCard size={9} /> Credit Card
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-tight bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
      <Landmark size={9} /> Loan
    </span>
  );
}

export const DebtList: React.FC<DebtListProps> = ({ debts, onSelectDebt }) => {
  const sorted = [...debts].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <div className="soft-card p-6">
      <h6 className="text-soft-dark font-bold text-sm uppercase mb-4">Accounts</h6>

      <div className="space-y-3">
        {sorted.map(debt => (
          <div
            key={debt.id}
            onClick={() => onSelectDebt(debt)}
            className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer hover:shadow-md hover:border-gray-200 dark:hover:border-gray-600 transition-all flex items-center justify-between"
          >
            {/* Left: name + badges */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h3 className="font-bold text-soft-dark text-sm">{debt.name}</h3>
                <TypeBadge type={debt.type} />
              </div>
              <div className="flex items-center gap-3 flex-wrap text-[10px] text-soft-text font-semibold">
                <span className="flex items-center gap-1">
                  <Calendar size={10} />
                  Due {formatDueDate(debt.dueDate)}
                </span>
                <span className="flex items-center gap-1">
                  <Percent size={10} />
                  {(debt.interestRate * 100).toFixed(2)}% APR
                </span>
              </div>
            </div>

            {/* Right: balance + monthly payment + chevron */}
            <div className={cn('flex items-center gap-3 ml-4')}>
              <div className="text-right">
                <div className="text-base font-black text-soft-dark">
                  ${debt.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="text-[10px] text-soft-text font-semibold">
                  ${debt.amount.toFixed(2)}/mo
                </div>
              </div>
              <ChevronRight size={16} className="text-gray-300 dark:text-gray-600 flex-shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
