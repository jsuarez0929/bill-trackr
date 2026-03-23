import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, CheckSquare, Calendar, Lock, DollarSign } from 'lucide-react';
import { format, addMonths, subMonths } from 'date-fns';
import { MonthlyPeriod, MonthlyBillEntry } from '../types';
import { API_BASE } from '../api';
import { cn, getCategoryStyles, formatDueDate } from '../utils';

export const BillingTracker: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [period, setPeriod] = useState<MonthlyPeriod | null>(null);
  const [entries, setEntries] = useState<MonthlyBillEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [openingMonth, setOpeningMonth] = useState(false);
  const [closingMonth, setClosingMonth] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1; // date-fns months are 0-indexed

  const fetchPeriod = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/tracking/periods`);
      const periods: MonthlyPeriod[] = await res.json();
      const found = periods.find(p => p.year === year && p.month === month) ?? null;
      setPeriod(found);
      if (found) {
        const entryRes = await fetch(`${API_BASE}/tracking/periods/${found.id}/entries`);
        const data = await entryRes.json();
        setEntries(data);
      } else {
        setEntries([]);
      }
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    fetchPeriod();
  }, [fetchPeriod]);

  const handleOpenMonth = async () => {
    setOpeningMonth(true);
    try {
      await fetch(`${API_BASE}/tracking/periods`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, month }),
      });
      await fetchPeriod();
    } finally {
      setOpeningMonth(false);
    }
  };

  const handleTogglePaid = async (entry: MonthlyBillEntry) => {
    await fetch(`${API_BASE}/tracking/entries/${entry.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPaid: !entry.isPaid }),
    });
    await fetchPeriod();
  };

  const handleCloseMonth = async () => {
    if (!period) return;
    setClosingMonth(true);
    try {
      await fetch(`${API_BASE}/tracking/periods/${period.id}/close`, { method: 'POST' });
      await fetchPeriod();
    } finally {
      setClosingMonth(false);
    }
  };

  const total = entries.reduce((acc, e) => acc + e.amount, 0);
  const paid = entries.filter(e => e.isPaid).reduce((acc, e) => acc + e.amount, 0);
  const remaining = total - paid;
  const paidCount = entries.filter(e => e.isPaid).length;
  const isClosed = period?.status === 'closed';

  return (
    <div className="space-y-6">
      {/* Month Navigator */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentDate(d => subMonths(d, 1))}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-soft-dark"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <h3 className="text-xl font-bold text-soft-dark">
            {format(currentDate, 'MMMM yyyy')}
          </h3>
          {isClosed && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-soft-text mt-0.5">
              <Lock size={10} /> Closed
            </span>
          )}
        </div>
        <button
          onClick={() => setCurrentDate(d => addMonths(d, 1))}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-soft-dark"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {loading ? (
        <div className="soft-card p-12 text-center text-soft-text text-sm font-semibold animate-pulse">
          Loading...
        </div>
      ) : !period ? (
        /* No period yet — prompt to open */
        <div className="soft-card p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to mx-auto flex items-center justify-center">
            <DollarSign size={24} className="text-white" />
          </div>
          <div>
            <h4 className="font-bold text-soft-dark text-sm">No tracking started</h4>
            <p className="text-xs text-soft-text mt-1">
              Open {format(currentDate, 'MMMM')} to snapshot your current bills and start tracking payments.
            </p>
          </div>
          <button
            onClick={handleOpenMonth}
            disabled={openingMonth}
            className="soft-button disabled:opacity-50"
          >
            {openingMonth ? 'Opening...' : `Open ${format(currentDate, 'MMMM')}`}
          </button>
        </div>
      ) : (
        <>
          {/* Entry List */}
          <div className="soft-card p-6">
            <div className="flex justify-between items-center mb-6">
              <h6 className="text-soft-dark font-bold text-sm uppercase">
                Bills — {format(currentDate, 'MMMM yyyy')}
              </h6>
              <span className="text-xs font-bold text-soft-text">
                {paidCount} of {entries.length} paid
              </span>
            </div>

            <div className="space-y-4">
              {entries.length === 0 && (
                <p className="text-sm text-soft-text text-center py-4">No bills in this period.</p>
              )}
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className={cn(
                    "p-4 rounded-xl border border-gray-100 dark:border-gray-700 transition-all flex items-center justify-between",
                    entry.isPaid ? "bg-gray-50/50 dark:bg-gray-800/50" : "bg-white dark:bg-gray-800"
                  )}
                >
                  <div className="flex items-center gap-4 flex-1">
                    <button
                      onClick={() => !isClosed && handleTogglePaid(entry)}
                      disabled={isClosed}
                      className={cn(
                        "transition-all flex-shrink-0",
                        isClosed ? "cursor-not-allowed opacity-40" : "active:scale-90",
                        entry.isPaid ? "text-success-gradient-from" : "text-gray-300"
                      )}
                    >
                      {entry.isPaid ? (
                        <div className="w-6 h-6 rounded bg-success-gradient-from flex items-center justify-center text-white">
                          <CheckSquare size={16} />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded border-2 border-gray-200 dark:border-gray-600" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <h3 className={cn(
                        "font-bold text-soft-dark text-sm",
                        entry.isPaid && "text-soft-text opacity-60"
                      )}>
                        {entry.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className={cn("soft-badge", getCategoryStyles(entry.category))}>
                          {entry.category}
                        </span>
                        <span className="text-[10px] text-soft-text font-semibold flex items-center gap-1">
                          <Calendar size={10} />
                          Due: {formatDueDate(entry.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right ml-4">
                    <div className="text-sm font-bold text-soft-dark">
                      ${entry.amount.toFixed(2)}
                    </div>
                    <div className={cn(
                      "text-[10px] font-bold uppercase",
                      entry.isPaid ? "text-success-gradient-from" : "text-soft-text"
                    )}>
                      {entry.isPaid ? 'Paid' : 'Pending'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary Card */}
          <div className="soft-card p-6 bg-gradient-to-br from-soft-dark to-gray-800 text-white">
            <div className="flex justify-between items-center mb-4">
              <h6 className="text-white font-bold text-xs uppercase opacity-80">
                {format(currentDate, 'MMMM')} Summary
              </h6>
              {isClosed && (
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase bg-white/10 px-2 py-1 rounded-lg">
                  <Lock size={10} /> Closed
                </span>
              )}
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold opacity-80">Total Bills</span>
                <span className="text-lg font-bold">
                  ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold opacity-80">Paid</span>
                <span className="text-lg font-bold text-success-gradient-from">
                  ${paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-white/10">
                <span className="text-sm font-semibold opacity-80">Remaining</span>
                <span className="text-2xl font-black text-info-gradient-from">
                  ${remaining.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Close Month Button */}
            {!isClosed && (
              <button
                onClick={handleCloseMonth}
                disabled={closingMonth}
                className="mt-6 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-tight transition-all disabled:opacity-50"
              >
                {closingMonth ? 'Closing...' : `Close ${format(currentDate, 'MMMM')}`}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
