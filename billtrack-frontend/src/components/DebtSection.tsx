import React from 'react';
import { Plus, CreditCard, Landmark, TrendingDown } from 'lucide-react';
import { Debt } from '../types';
import { DebtList } from './DebtList';

interface DebtSectionProps {
  debts: Debt[];
  onAddDebt: () => void;
  onSelectDebt: (debt: Debt) => void;
}

export const DebtSection: React.FC<DebtSectionProps> = ({ debts, onAddDebt, onSelectDebt }) => {
  const totalDebt = debts.reduce((acc, d) => acc + d.balance, 0);
  const creditCardDebt = debts.filter(d => d.type === 'credit_card').reduce((acc, d) => acc + d.balance, 0);
  const loanDebt = debts.filter(d => d.type === 'loan').reduce((acc, d) => acc + d.balance, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-soft-dark">Debt</h2>
          <p className="text-xs text-soft-text mt-0.5">{debts.length} account{debts.length !== 1 ? 's' : ''} tracked</p>
        </div>
        <button
          onClick={onAddDebt}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-tight shadow-lg shadow-primary/20 hover:bg-primary-variant transition-all active:scale-[0.98]"
        >
          <Plus size={14} /> Add Debt
        </button>
      </div>

      {/* Total Debt Banner */}
      <div className="soft-card p-6 bg-gradient-to-br from-soft-dark to-gray-800 text-white">
        <div className="flex justify-between items-center mb-2">
          <h6 className="text-white font-bold text-xs uppercase opacity-70">Total Debt</h6>
          <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
            <TrendingDown size={18} className="text-white" />
          </div>
        </div>
        <p className="text-3xl font-black">
          ${totalDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </p>
        <p className="text-[10px] opacity-50 mt-1 uppercase tracking-tight">outstanding balance across all accounts</p>
      </div>

      {/* Breakdown Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="soft-card p-4 flex items-center gap-4">
          <div className="soft-icon-box bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to">
            <CreditCard size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-soft-text">Credit Cards</p>
            <h5 className="text-lg font-bold text-soft-dark">
              ${creditCardDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </h5>
            <p className="text-[10px] text-soft-text">
              {debts.filter(d => d.type === 'credit_card').length} account{debts.filter(d => d.type === 'credit_card').length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        <div className="soft-card p-4 flex items-center gap-4">
          <div className="soft-icon-box bg-gradient-to-br from-info-gradient-from to-info-gradient-to">
            <Landmark size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-soft-text">Loans</p>
            <h5 className="text-lg font-bold text-soft-dark">
              ${loanDebt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </h5>
            <p className="text-[10px] text-soft-text">
              {debts.filter(d => d.type === 'loan').length} account{debts.filter(d => d.type === 'loan').length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Debt List */}
      {debts.length === 0 ? (
        <div className="soft-card p-12 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
            <TrendingDown size={24} className="text-soft-text opacity-40" />
          </div>
          <p className="text-sm font-bold text-soft-dark">No debts tracked yet</p>
          <p className="text-xs text-soft-text">Add a credit card or loan to start tracking your balances</p>
          <button
            onClick={onAddDebt}
            className="mt-2 flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-tight shadow-lg shadow-primary/20 hover:bg-primary-variant transition-all"
          >
            <Plus size={14} /> Add Your First Debt
          </button>
        </div>
      ) : (
        <DebtList debts={debts} onSelectDebt={onSelectDebt} />
      )}
    </div>
  );
};
