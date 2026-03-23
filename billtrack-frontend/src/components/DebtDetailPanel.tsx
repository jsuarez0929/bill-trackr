import React, { useState, useEffect, useRef } from 'react';
import { X, Edit2, Trash2, DollarSign, Calendar, Percent, TrendingDown, CreditCard, Landmark } from 'lucide-react';
import { motion } from 'motion/react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { format } from 'date-fns';
import { Debt, DebtPaymentHistory } from '../types';
import { API_BASE } from '../api';
import { cn, formatDueDate, calculateAmortization, AmortizationRow } from '../utils';
import { AddDebtModal } from './AddDebtModal';

interface DebtDetailPanelProps {
  debt: Debt;
  onClose: () => void;
  onEdit: (id: string, changes: Omit<Debt, 'id'>) => void;
  onDelete: (id: string) => void;
  onRecordPayment: (debtId: string, amount: number) => Promise<void>;
}

export const DebtDetailPanel: React.FC<DebtDetailPanelProps> = ({
  debt,
  onClose,
  onEdit,
  onDelete,
  onRecordPayment,
}) => {
  const [history, setHistory] = useState<DebtPaymentHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [amortization, setAmortization] = useState<AmortizationRow[]>([]);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHistoryLoading(true);
    fetch(`${API_BASE}/debts/${debt.id}/history`)
      .then(r => r.json())
      .then((data: DebtPaymentHistory[]) => setHistory([...data].reverse()))
      .finally(() => setHistoryLoading(false));
  }, [debt.id]);

  useEffect(() => {
    const rows = calculateAmortization(debt.balance, debt.interestRate, debt.amount);
    setAmortization(rows);
  }, [debt.balance, debt.interestRate, debt.amount]);

  const handleRecordPayment = async () => {
    const amount = parseFloat(paymentAmount);
    if (!amount || amount <= 0) return;
    setPaymentLoading(true);
    try {
      await onRecordPayment(debt.id, amount);
      setPaymentAmount('');
      // Refresh history
      fetch(`${API_BASE}/debts/${debt.id}/history`)
        .then(r => r.json())
        .then((data: DebtPaymentHistory[]) => setHistory([...data].reverse()));
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleDelete = () => {
    onDelete(debt.id);
    onClose();
  };

  const chartData = history.map(h => ({
    label: format(new Date(h.paidAt), 'MMM d'),
    amount: h.amount,
  }));

  const TypeIcon = debt.type === 'credit_card' ? CreditCard : Landmark;
  const typeLabel = debt.type === 'credit_card' ? 'Credit Card' : 'Loan';
  const typeBadgeClass = debt.type === 'credit_card'
    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
    : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';

  const payoffMonths = amortization.length;
  const payoffLabel = payoffMonths < 360
    ? `${payoffMonths} month${payoffMonths !== 1 ? 's' : ''} to pay off`
    : '30+ years to pay off';

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Slide-in Panel */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed right-0 top-0 h-full w-full max-w-md bg-white dark:bg-gray-900 shadow-2xl z-50 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex items-start justify-between">
          <div className="flex-1 min-w-0 pr-4">
            <h2 className="text-xl font-bold text-soft-dark truncate">{debt.name}</h2>
            <span className={cn(
              'mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-tight',
              typeBadgeClass
            )}>
              <TypeIcon size={9} /> {typeLabel}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors text-soft-text flex-shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 gap-4">
            <InfoCard
              icon={<TrendingDown size={16} />}
              label="Balance"
              value={`$${debt.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
              valueClass="text-soft-dark font-bold"
            />
            <InfoCard
              icon={<Percent size={16} />}
              label="Interest Rate"
              value={`${(debt.interestRate * 100).toFixed(2)}% APR`}
              valueClass="text-soft-dark font-bold"
            />
            <InfoCard
              icon={<DollarSign size={16} />}
              label="Monthly Payment"
              value={`$${debt.amount.toFixed(2)}`}
              valueClass="text-soft-dark font-bold"
            />
            <InfoCard
              icon={<Calendar size={16} />}
              label="Due Date"
              value={formatDueDate(debt.dueDate)}
              valueClass="text-soft-dark font-bold"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-soft-dark text-xs font-bold uppercase tracking-tight"
            >
              <Edit2 size={14} /> Edit
            </button>
            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors text-danger-gradient-from text-xs font-bold uppercase tracking-tight"
              >
                <Trash2 size={14} /> Delete
              </button>
            ) : (
              <div className="flex-1 flex gap-2">
                <button
                  onClick={handleDelete}
                  className="flex-1 py-2.5 rounded-xl bg-danger-gradient-from text-white text-xs font-bold uppercase tracking-tight hover:opacity-90 transition-opacity"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-soft-text text-xs font-bold uppercase tracking-tight hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Record Payment */}
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 space-y-3">
            <h6 className="text-soft-dark font-bold text-xs uppercase">Record Payment</h6>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-soft-text text-sm font-bold">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(e.target.value)}
                  className="w-full pl-7 pr-4 py-2 rounded-xl border border-slate-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm transition-all"
                  onKeyDown={e => e.key === 'Enter' && handleRecordPayment()}
                />
              </div>
              <button
                onClick={handleRecordPayment}
                disabled={paymentLoading || !paymentAmount || parseFloat(paymentAmount) <= 0}
                className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold uppercase tracking-tight shadow-lg shadow-primary/20 hover:bg-primary-variant transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
              >
                {paymentLoading ? '...' : 'Record'}
              </button>
            </div>
          </div>

          {/* Amortization Schedule */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h6 className="text-soft-dark font-bold text-xs uppercase">Amortization Schedule</h6>
              {amortization.length > 0 && (
                <span className="text-[10px] text-soft-text font-semibold">{payoffLabel}</span>
              )}
            </div>

            {amortization.length === 0 ? (
              <div className="text-xs text-soft-text text-center py-6">
                Balance is zero — fully paid off! 🎉
              </div>
            ) : (
              <div
                ref={tableContainerRef}
                className="rounded-xl border border-gray-100 dark:border-gray-700 overflow-auto max-h-64"
              >
                <table className="w-full text-[11px] text-soft-dark">
                  <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                    <tr>
                      <th className="px-3 py-2 text-left font-bold uppercase text-soft-text">Mo.</th>
                      <th className="px-3 py-2 text-right font-bold uppercase text-soft-text">Payment</th>
                      <th className="px-3 py-2 text-right font-bold uppercase text-soft-text">Principal</th>
                      <th className="px-3 py-2 text-right font-bold uppercase text-soft-text">Interest</th>
                      <th className="px-3 py-2 text-right font-bold uppercase text-soft-text">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {amortization.map(row => (
                      <tr
                        key={row.month}
                        className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <td className="px-3 py-2 font-semibold text-soft-text">{row.month}</td>
                        <td className="px-3 py-2 text-right font-semibold">${row.payment.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right text-success-gradient-from font-semibold">${row.principal.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right text-danger-gradient-from font-semibold">${row.interest.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-bold">${row.remainingBalance.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payment History Chart */}
          <div>
            <h6 className="text-soft-dark font-bold text-xs uppercase mb-4">Payment History</h6>
            {historyLoading ? (
              <div className="h-36 flex items-center justify-center text-soft-text text-sm animate-pulse">
                Loading history...
              </div>
            ) : chartData.length === 0 ? (
              <div className="h-36 flex flex-col items-center justify-center text-soft-text text-sm space-y-1">
                <DollarSign size={24} className="opacity-30" />
                <p className="text-xs font-semibold">No payments recorded yet</p>
                <p className="text-[10px] opacity-70">Use the form above to record a payment</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={150}>
                <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: 'var(--color-soft-text)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: 'var(--color-soft-text)' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={v => `$${v}`}
                  />
                  <Tooltip
                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Payment']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: 'none',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="amount" fill="#17ad37" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </motion.div>

      {/* Edit Modal — rendered on top of the panel */}
      {isEditModalOpen && (
        <AddDebtModal
          initialValues={debt}
          onClose={() => setIsEditModalOpen(false)}
          onEdit={(id, changes) => {
            onEdit(id, changes);
            setIsEditModalOpen(false);
          }}
        />
      )}
    </>
  );
};

function InfoCard({
  icon,
  label,
  value,
  valueClass,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 space-y-1">
      <div className="flex items-center gap-1.5 text-soft-text">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-tight">{label}</span>
      </div>
      <p className={cn('text-sm', valueClass)}>{value}</p>
    </div>
  );
}
