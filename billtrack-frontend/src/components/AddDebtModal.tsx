import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Debt } from '../types';

interface AddDebtModalProps {
  onClose: () => void;
  onAdd?: (debt: Omit<Debt, 'id'>) => void;
  initialValues?: Debt;
  onEdit?: (id: string, changes: Omit<Debt, 'id'>) => void;
}

export const AddDebtModal: React.FC<AddDebtModalProps> = ({
  onClose,
  onAdd,
  initialValues,
  onEdit,
}) => {
  const isEditMode = !!initialValues;

  const [name, setName] = useState(initialValues?.name ?? '');
  const [type, setType] = useState<'credit_card' | 'loan'>(initialValues?.type ?? 'credit_card');
  const [balance, setBalance] = useState(initialValues?.balance?.toString() ?? '');
  const [amount, setAmount] = useState(initialValues?.amount?.toString() ?? '');
  const [dueDate, setDueDate] = useState(
    initialValues?.dueDate ?? new Date().toISOString().split('T')[0]
  );
  const [interestRate, setInterestRate] = useState(
    // Store as % in the field (e.g. 24 for 24%), convert to decimal on submit
    initialValues ? (initialValues.interestRate * 100).toFixed(2) : ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !balance || !amount || !interestRate) return;

    const payload: Omit<Debt, 'id'> = {
      name,
      type,
      balance: parseFloat(balance),
      amount: parseFloat(amount),
      dueDate,
      interestRate: parseFloat(interestRate) / 100, // convert % → decimal
    };

    if (isEditMode && onEdit && initialValues) {
      onEdit(initialValues.id, payload);
    } else if (onAdd) {
      onAdd(payload);
    }
    onClose();
  };

  const inputClass =
    'w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all';

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-xl font-bold dark:text-white">
            {isEditMode ? 'Edit Debt' : 'Add Debt'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-full transition-colors dark:text-gray-400"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Chase Sapphire, Car Loan"
              className={inputClass}
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Type</label>
            <select
              className={inputClass + ' bg-white dark:bg-gray-700'}
              value={type}
              onChange={e => setType(e.target.value as 'credit_card' | 'loan')}
            >
              <option value="credit_card">Credit Card</option>
              <option value="loan">Loan</option>
            </select>
          </div>

          {/* Balance + Monthly Payment */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Balance ($)</label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                className={inputClass}
                value={balance}
                onChange={e => setBalance(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Monthly Payment ($)</label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                className={inputClass}
                value={amount}
                onChange={e => setAmount(e.target.value)}
              />
            </div>
          </div>

          {/* Due Date + Interest Rate */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Due Date</label>
              <input
                type="date"
                required
                className={inputClass}
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Interest Rate (%)</label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="e.g. 24.99"
                className={inputClass}
                value={interestRate}
                onChange={e => setInterestRate(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              className="w-full bg-primary text-white py-3 rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary-variant transition-all active:scale-[0.98]"
            >
              {isEditMode ? 'Save Changes' : 'Add Debt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
