import React, { useState } from 'react';
import { X } from 'lucide-react';

interface AddCategoryModalProps {
  onClose: () => void;
  onAdd: (category: { name: string; limit: number }) => void;
}

export const AddCategoryModal: React.FC<AddCategoryModalProps> = ({ onClose, onAdd }) => {
  const [name, setName] = useState('');
  const [limit, setLimit] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !limit) return;
    onAdd({
      name,
      limit: parseFloat(limit)
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-xl font-bold dark:text-white">New Budget Category</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-full transition-colors dark:text-gray-400">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Groceries"
              className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Monthly Limit ($)</label>
            <input
              type="number"
              step="0.01"
              required
              placeholder="0.00"
              className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
              value={limit}
              onChange={e => setLimit(e.target.value)}
            />
          </div>
          
          <div className="pt-4">
            <button 
              type="submit"
              className="w-full bg-primary text-white py-3 rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary-variant transition-all active:scale-[0.98]"
            >
              Create Category
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
