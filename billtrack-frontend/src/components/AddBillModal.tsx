import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Bill } from '../types';

interface AddBillModalProps {
  categories: string[];
  onClose: () => void;
  // Add mode
  onAdd?: (bill: { name: string; amount: number; dueDate: string; category: string }) => void;
  // Edit mode
  initialValues?: Bill;
  onEdit?: (id: string, changes: { name: string; amount: number; dueDate: string; category: string }) => void;
}

export const AddBillModal: React.FC<AddBillModalProps> = ({
  categories,
  onClose,
  onAdd,
  initialValues,
  onEdit,
}) => {
  const isEditMode = !!initialValues;

  const [name, setName] = useState(initialValues?.name ?? '');
  const [amount, setAmount] = useState(initialValues?.amount?.toString() ?? '');
  const [dueDate, setDueDate] = useState(
    initialValues?.dueDate ?? new Date().toISOString().split('T')[0]
  );
  const [category, setCategory] = useState(
    initialValues?.category ?? categories[0] ?? ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount || !category) return;

    const payload = { name, amount: parseFloat(amount), dueDate, category };

    if (isEditMode && onEdit && initialValues) {
      onEdit(initialValues.id, payload);
    } else if (onAdd) {
      onAdd(payload);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-xl font-bold dark:text-white">
            {isEditMode ? 'Edit Bill' : 'Add New Bill'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-full transition-colors dark:text-gray-400">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Bill Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Electricity"
              className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Amount ($)</label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                value={amount}
                onChange={e => setAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Due Date</label>
              <input
                type="date"
                required
                className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
            {categories.length > 0 ? (
              <select
                className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all bg-white dark:bg-gray-700"
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            ) : (
              <div className="text-sm text-red-500 bg-red-50 p-3 rounded-xl">
                Please create a budget category first.
              </div>
            )}
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={categories.length === 0}
              className="w-full bg-primary text-white py-3 rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary-variant transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isEditMode ? 'Save Changes' : 'Add Bill'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
