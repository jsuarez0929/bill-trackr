import React, { useState, useMemo } from 'react';
import { Bill } from '../types';
import { CheckSquare, Calendar, Trash2, ChevronRight } from 'lucide-react';
import { cn, getCategoryStyles, formatDueDate } from '../utils';

interface BillListProps {
  bills: Bill[];
  onTogglePaid: (id: string) => void;
  onSelectBill?: (bill: Bill) => void;
  showStatus?: boolean;   // defaults true; set false in the Bills master list
  showFilter?: boolean;   // defaults false; set true in the Bills master list
}

export const BillList: React.FC<BillListProps> = ({
  bills,
  onTogglePaid,
  onSelectBill,
  showStatus = true,
  showFilter = false,
}) => {
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  };

  const clearFilters = () => setSelectedCategories(new Set());

  const isFiltered = selectedCategories.size > 0;

  // Sort by due date (n/a goes last), then filter by selected categories
  const sortedAndFiltered = useMemo(() => {
    const sorted = [...bills].sort((a, b) => {
      if (a.dueDate === 'n/a') return 1;
      if (b.dueDate === 'n/a') return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
    if (!isFiltered) return sorted;
    return sorted.filter(b => selectedCategories.has(b.category));
  }, [bills, selectedCategories, isFiltered]);

  // Derive unique categories from the full bill list for filter pills
  const categories = useMemo(() => {
    return Array.from(new Set(bills.map(b => b.category))).sort();
  }, [bills]);

  const total = bills.reduce((acc, b) => acc + b.amount, 0);
  const leftToPay = bills.filter(b => !b.isPaid).reduce((acc, b) => acc + b.amount, 0);

  return (
    <div className="space-y-6">
      <div className="soft-card p-6">
        <div className="flex justify-between items-center mb-4">
          <h6 className="text-soft-dark font-bold text-sm uppercase">
            {showFilter ? 'Bills' : 'Billing Information'}
          </h6>
          {showFilter && isFiltered && (
            <span className="text-[10px] font-bold text-soft-text uppercase">
              {sortedAndFiltered.length} of {bills.length}
            </span>
          )}
        </div>

        {/* Category Filter Pills */}
        {showFilter && categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-5">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tight transition-all border",
                  selectedCategories.has(cat)
                    ? "bg-soft-dark text-white border-soft-dark dark:bg-white dark:text-gray-900 dark:border-white"
                    : "bg-transparent text-soft-text border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500"
                )}
              >
                {cat}
              </button>
            ))}
            {isFiltered && (
              <button
                onClick={clearFilters}
                className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tight transition-all border border-danger-gradient-from text-danger-gradient-from hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                Clear All
              </button>
            )}
          </div>
        )}

        <div className="space-y-4">
          {sortedAndFiltered.length === 0 && (
            <p className="text-sm text-soft-text text-center py-6">No bills in this category.</p>
          )}
          {sortedAndFiltered.map((bill) => (
            <div
              key={bill.id}
              onClick={() => onSelectBill?.(bill)}
              className={cn(
                "p-4 rounded-xl border border-gray-100 dark:border-gray-700 transition-all flex items-center justify-between",
                showStatus && bill.isPaid ? "bg-gray-50/50 dark:bg-gray-800/50" : "bg-white dark:bg-gray-800",
                onSelectBill && "cursor-pointer hover:shadow-md hover:border-gray-200 dark:hover:border-gray-600"
              )}
            >
              <div className="flex items-center gap-4 flex-1">
                {showStatus && (
                  <button
                    onClick={e => { e.stopPropagation(); onTogglePaid(bill.id); }}
                    className={cn(
                      "transition-all active:scale-90 flex-shrink-0",
                      bill.isPaid ? "text-success-gradient-from" : "text-gray-300"
                    )}
                  >
                    {bill.isPaid ? (
                      <div className="w-6 h-6 rounded bg-success-gradient-from flex items-center justify-center text-white">
                        <CheckSquare size={16} />
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded border-2 border-gray-200 dark:border-gray-600" />
                    )}
                  </button>
                )}

                <div className="flex-1 min-w-0">
                  <h3 className={cn(
                    "font-bold text-soft-dark text-sm",
                    showStatus && bill.isPaid && "text-soft-text opacity-60"
                  )}>
                    {bill.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className={cn("soft-badge", getCategoryStyles(bill.category))}>
                      {bill.category}
                    </span>
                    <span className="text-[10px] text-soft-text font-semibold flex items-center gap-1">
                      <Calendar size={10} />
                      Due: {formatDueDate(bill.dueDate)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 ml-4">
                <div className="text-right">
                  <div className="text-sm font-bold text-soft-dark">
                    ${bill.amount.toFixed(2)}
                  </div>
                  {showStatus && (
                    <div className={cn(
                      "text-[10px] font-bold uppercase",
                      bill.isPaid ? "text-success-gradient-from" : "text-soft-text"
                    )}>
                      {bill.isPaid ? 'Paid' : 'Pending'}
                    </div>
                  )}
                </div>
                {onSelectBill && (
                  <ChevronRight size={16} className="text-gray-300 dark:text-gray-600 flex-shrink-0" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="soft-card p-6 bg-gradient-to-br from-soft-dark to-gray-800 text-white">
        <div className="flex justify-between items-center mb-4">
          <h6 className="text-white font-bold text-xs uppercase opacity-80">Summary</h6>
          <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
            <Trash2 size={18} className="text-white" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold opacity-80">Total Expenses</span>
            <span className="text-xl font-bold">${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between items-center pt-4 border-t border-white/10">
            <span className="text-sm font-semibold opacity-80">Remaining to Pay</span>
            <span className="text-2xl font-black text-info-gradient-from">${leftToPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
