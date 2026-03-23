import React from 'react';
import { Budget } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { CreditCard, Wallet, TrendingUp } from 'lucide-react';

interface BudgetOverviewProps {
  budgets: Budget[];
}

const COLORS = ['#cb0c9f', '#17ad37', '#21d4fd', '#ffde03', '#344767', '#82d616', '#ea0606'];

export const BudgetOverview: React.FC<BudgetOverviewProps> = ({ budgets }) => {
  const totalLimit = budgets.reduce((acc, b) => acc + b.limit, 0);
  const totalSpent = budgets.reduce((acc, b) => acc + b.spent, 0);
  const remaining = Math.max(0, totalLimit - totalSpent);
  const percentSpent = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;

  const chartData = budgets.map(b => ({
    name: b.category,
    value: b.spent
  })).filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="soft-card p-4 flex items-center gap-4">
          <div className="soft-icon-box bg-gradient-to-br from-soft-dark to-gray-800">
            <Wallet size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-soft-text">Total Budget</p>
            <h5 className="text-lg font-bold text-soft-dark">${totalLimit.toLocaleString()}</h5>
          </div>
        </div>
        
        <div className="soft-card p-4 flex items-center gap-4">
          <div className="soft-icon-box bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to">
            <CreditCard size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-soft-text">Total Spent</p>
            <h5 className="text-lg font-bold text-soft-dark">${totalSpent.toLocaleString()}</h5>
          </div>
        </div>

        <div className="soft-card p-4 flex items-center gap-4">
          <div className="soft-icon-box bg-gradient-to-br from-success-gradient-from to-success-gradient-to">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-soft-text">Left to Pay</p>
            <h5 className="text-lg font-bold text-soft-dark">${remaining.toLocaleString()}</h5>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="soft-card p-6">
          <h6 className="text-soft-dark font-bold text-sm uppercase mb-6">Spending Breakdown</h6>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 20px 27px 0 rgba(0,0,0,0.05)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex flex-wrap gap-4 justify-center">
            {chartData.map((d, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-[10px] font-bold text-soft-text uppercase">{d.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="soft-card p-6">
          <h6 className="text-soft-dark font-bold text-sm uppercase mb-6">Budget Progress</h6>
          <div className="space-y-6">
            {budgets.map((budget, idx) => {
              const usage = (budget.spent / budget.limit) * 100;
              return (
                <div key={budget.id}>
                  <div className="flex justify-between text-[10px] font-bold uppercase mb-1.5">
                    <span className="text-soft-dark">{budget.category}</span>
                    <span className="text-soft-text">{usage.toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full transition-all duration-500 rounded-full" 
                      style={{ 
                        width: `${Math.min(100, usage)}%`,
                        backgroundColor: COLORS[idx % COLORS.length]
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
