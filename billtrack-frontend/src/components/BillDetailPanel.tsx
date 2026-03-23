import React, { useState, useEffect } from 'react';
import { X, Edit2, Trash2, Calendar, Tag, DollarSign, CheckCircle, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { format } from 'date-fns';
import { Bill } from '../types';
import { API_BASE } from '../api';
import { cn, getCategoryStyles, formatDueDate } from '../utils';
import { AddBillModal } from './AddBillModal';

interface BillHistoryEntry {
  year: number;
  month: number;
  amount: number;
  isPaid: boolean;
}

interface BillDetailPanelProps {
  bill: Bill;
  categories: string[];
  onClose: () => void;
  onEdit: (id: string, changes: { name: string; amount: number; dueDate: string; category: string }) => void;
  onDelete: (id: string) => void;
}

export const BillDetailPanel: React.FC<BillDetailPanelProps> = ({
  bill,
  categories,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [history, setHistory] = useState<BillHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setHistoryLoading(true);
    fetch(`${API_BASE}/bills/${bill.id}/history`)
      .then(r => r.json())
      .then((data: BillHistoryEntry[]) => {
        // Reverse so chart shows oldest → newest left to right
        setHistory([...data].reverse());
      })
      .finally(() => setHistoryLoading(false));
  }, [bill.id]);

  const handleEdit = (id: string, changes: { name: string; amount: number; dueDate: string; category: string }) => {
    onEdit(id, changes);
    setIsEditModalOpen(false);
  };

  const handleDelete = () => {
    onDelete(bill.id);
    onClose();
  };

  const chartData = history.map(h => ({
    label: format(new Date(h.year, h.month - 1), 'MMM yy'),
    amount: h.amount,
  }));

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
            <h2 className="text-xl font-bold text-soft-dark truncate">{bill.name}</h2>
            <span className={cn('soft-badge mt-2 inline-block', getCategoryStyles(bill.category))}>
              {bill.category}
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

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-4">
            <InfoCard
              icon={<DollarSign size={16} />}
              label="Amount Due"
              value={`$${bill.amount.toFixed(2)}`}
              valueClass="text-soft-dark font-bold"
            />
            <InfoCard
              icon={<Calendar size={16} />}
              label="Due Date"
              value={formatDueDate(bill.dueDate)}
              valueClass="text-soft-dark font-bold"
            />
            <InfoCard
              icon={<Tag size={16} />}
              label="Category"
              value={bill.category}
              valueClass="text-soft-dark font-bold"
            />
            <InfoCard
              icon={bill.isPaid ? <CheckCircle size={16} /> : <Clock size={16} />}
              label="Status"
              value={bill.isPaid ? 'Paid' : 'Pending'}
              valueClass={bill.isPaid ? 'text-success-gradient-from font-bold' : 'text-soft-text font-bold'}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-soft-dark text-xs font-bold uppercase tracking-tight"
            >
              <Edit2 size={14} /> Edit Bill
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

          {/* History Chart */}
          <div>
            <h6 className="text-soft-dark font-bold text-xs uppercase mb-4">Amount History</h6>
            {historyLoading ? (
              <div className="h-40 flex items-center justify-center text-soft-text text-sm animate-pulse">
                Loading history...
              </div>
            ) : chartData.length === 0 ? (
              <div className="h-40 flex flex-col items-center justify-center text-soft-text text-sm space-y-1">
                <DollarSign size={24} className="opacity-30" />
                <p className="text-xs font-semibold">No history yet</p>
                <p className="text-[10px] opacity-70">History builds as months are tracked &amp; closed</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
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
                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Amount']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: 'none',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="amount" fill="#21d4fd" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </motion.div>

      {/* Edit Modal — rendered on top of the panel */}
      {isEditModalOpen && (
        <AddBillModal
          categories={categories}
          initialValues={bill}
          onClose={() => setIsEditModalOpen(false)}
          onEdit={handleEdit}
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
