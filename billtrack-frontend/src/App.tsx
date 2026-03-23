import { useState, useEffect } from 'react';
import { Wallet, Receipt, LayoutDashboard, Settings, LogOut, PieChart as PieChartIcon, Bell, Moon, Sun, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Bill, Budget, Debt } from './types';
import { BillList } from './components/BillList';
import { BudgetOverview } from './components/BudgetOverview';
import { Dashboard } from './components/Dashboard';
import { AddBillModal } from './components/AddBillModal';
import { AddCategoryModal } from './components/AddCategoryModal';
import { BillingTracker } from './components/BillingTracker';
import { BillDetailPanel } from './components/BillDetailPanel';
import { DebtSection } from './components/DebtSection';
import { AddDebtModal } from './components/AddDebtModal';
import { DebtDetailPanel } from './components/DebtDetailPanel';
import { cn } from './utils';
import { API_BASE } from './api';

export default function App() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'bills' | 'budgets' | 'debt'>('dashboard');
  const [billingSubTab, setBillingSubTab] = useState<'bills' | 'tracking'>('bills');
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null);
  const [isAddBillModalOpen, setIsAddBillModalOpen] = useState(false);
  const [isAddCategoryModalOpen, setIsAddCategoryModalOpen] = useState(false);
  const [isAddDebtModalOpen, setIsAddDebtModalOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    if (saved !== null) return saved === 'true';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', String(darkMode));
  }, [darkMode]);

  const fetchBills = () =>
    fetch(`${API_BASE}/bills`).then(r => r.json()).then(setBills);

  const fetchBudgets = () =>
    fetch(`${API_BASE}/budgets`).then(r => r.json()).then(setBudgets);

  const fetchDebts = () =>
    fetch(`${API_BASE}/debts`).then(r => r.json()).then(setDebts);

  useEffect(() => {
    fetchBills();
    fetchBudgets();
    fetchDebts();
  }, []);

  const handleTogglePaid = async (id: string) => {
    const bill = bills.find(b => b.id === id);
    if (!bill) return;
    await fetch(`${API_BASE}/bills/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPaid: !bill.isPaid }),
    });
    fetchBills();
    fetchBudgets();
  };

  const handleAddBill = async (newBill: { name: string; amount: number; dueDate: string; category: string }) => {
    await fetch(`${API_BASE}/bills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newBill),
    });
    fetchBills();
    fetchBudgets();
  };

  const handleEditBill = async (id: string, changes: { name: string; amount: number; dueDate: string; category: string }) => {
    await fetch(`${API_BASE}/bills/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    });
    await fetchBills();
    await fetchBudgets();
    // Keep the panel open with updated data
    setSelectedBill(prev => prev?.id === id ? { ...prev, ...changes } : prev);
  };

  const handleDeleteBill = async (id: string) => {
    await fetch(`${API_BASE}/bills/${id}`, { method: 'DELETE' });
    setSelectedBill(null);
    fetchBills();
    fetchBudgets();
  };

  const handleAddDebt = async (newDebt: Omit<Debt, 'id'>) => {
    await fetch(`${API_BASE}/debts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newDebt),
    });
    fetchDebts();
  };

  const handleEditDebt = async (id: string, changes: Omit<Debt, 'id'>) => {
    await fetch(`${API_BASE}/debts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    });
    await fetchDebts();
    setSelectedDebt(prev => prev?.id === id ? { ...prev, ...changes, id } : prev);
  };

  const handleDeleteDebt = async (id: string) => {
    await fetch(`${API_BASE}/debts/${id}`, { method: 'DELETE' });
    setSelectedDebt(null);
    fetchDebts();
  };

  const handleRecordPayment = async (debtId: string, amount: number) => {
    await fetch(`${API_BASE}/debts/${debtId}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });
    await fetchDebts();
    // Update panel with new balance
    setSelectedDebt(prev =>
      prev?.id === debtId ? { ...prev, balance: Math.max(0, prev.balance - amount) } : prev
    );
  };

  const handleAddCategory = async (newCat: { name: string; limit: number }) => {
    await fetch(`${API_BASE}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: newCat.name, limit: newCat.limit }),
    });
    fetchBudgets();
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-soft-bg">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-64 flex-col bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-r border-gray-100 dark:border-gray-700 p-6 sticky top-0 h-screen">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="soft-icon-box bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to">
            <Wallet size={20} />
          </div>
          <h1 className="text-sm font-bold tracking-tight text-soft-dark uppercase">Soft Budget</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarLink 
            icon={<LayoutDashboard size={18} />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarLink 
            icon={<Receipt size={18} />} 
            label="Billing" 
            active={activeTab === 'bills'} 
            onClick={() => setActiveTab('bills')} 
          />
          <SidebarLink
            icon={<PieChartIcon size={18} />}
            label="Budgets"
            active={activeTab === 'budgets'}
            onClick={() => setActiveTab('budgets')}
          />
          <SidebarLink
            icon={<CreditCard size={18} />}
            label="Debt"
            active={activeTab === 'debt'}
            onClick={() => setActiveTab('debt')}
          />
        </nav>

        <div className="pt-6 border-t border-gray-100 dark:border-gray-700 space-y-2">
          <SidebarLink icon={<Settings size={18} />} label="Profile" />
          <SidebarLink icon={<LogOut size={18} />} label="Logout" className="text-red-500 hover:bg-red-50" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative pb-24 md:pb-0 overflow-y-auto">
        {/* Header - Desktop/Mobile */}
        <header className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-md border-b border-gray-100 dark:border-gray-700 p-4 md:p-6 sticky top-0 z-40 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-sm font-bold text-soft-dark uppercase tracking-wider">
              {activeTab === 'dashboard' ? 'Overview' : activeTab === 'bills' ? 'Billing' : activeTab === 'budgets' ? 'Budgets' : 'Debt'}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-2 text-soft-text hover:text-soft-dark transition-colors">
              <Bell size={20} />
            </button>
            <button
              onClick={() => setDarkMode(d => !d)}
              className="p-2 text-soft-text hover:text-soft-dark transition-colors"
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-info-gradient-from to-info-gradient-to" />
          </div>
        </header>

        <div className="p-4 md:p-8 max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Dashboard
                  bills={bills}
                  budgets={budgets}
                  debts={debts}
                  onAddBill={() => setIsAddBillModalOpen(true)}
                  onSelectBill={setSelectedBill}
                  onTogglePaid={handleTogglePaid}
                  onGoToTracking={() => { setActiveTab('bills'); setBillingSubTab('tracking'); }}
                  onGoToDebt={() => setActiveTab('debt')}
                />
              </motion.div>
            )}

            {activeTab === 'bills' && (
              <motion.div
                key="bills"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                {/* Sub-tab header */}
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-2">
                    <h3 className="text-2xl font-bold text-soft-dark mr-4">Billing</h3>
                    <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                      <button
                        onClick={() => setBillingSubTab('bills')}
                        className={cn(
                          "px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-tight transition-all",
                          billingSubTab === 'bills'
                            ? "bg-white dark:bg-gray-700 shadow text-soft-dark"
                            : "text-soft-text hover:text-soft-dark"
                        )}
                      >
                        Bills
                      </button>
                      <button
                        onClick={() => setBillingSubTab('tracking')}
                        className={cn(
                          "px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-tight transition-all",
                          billingSubTab === 'tracking'
                            ? "bg-white dark:bg-gray-700 shadow text-soft-dark"
                            : "text-soft-text hover:text-soft-dark"
                        )}
                      >
                        Tracking
                      </button>
                    </div>
                  </div>
                  {billingSubTab === 'bills' && (
                    <button
                      onClick={() => setIsAddBillModalOpen(true)}
                      className="soft-button"
                    >
                      Add Bill
                    </button>
                  )}
                </div>

                {/* Sub-tab content */}
                {billingSubTab === 'bills' && (
                  <BillList bills={bills} onTogglePaid={handleTogglePaid} onSelectBill={setSelectedBill} showStatus={false} showFilter={true} />
                )}
                {billingSubTab === 'tracking' && (
                  <BillingTracker />
                )}
              </motion.div>
            )}

            {activeTab === 'debt' && (
              <motion.div
                key="debt"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <DebtSection
                  debts={debts}
                  onAddDebt={() => setIsAddDebtModalOpen(true)}
                  onSelectDebt={setSelectedDebt}
                />
              </motion.div>
            )}

            {activeTab === 'budgets' && (
              <motion.div
                key="budgets"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-bold text-soft-dark">Budgets</h3>
                  <button 
                    onClick={() => setIsAddCategoryModalOpen(true)}
                    className="soft-button bg-gradient-to-br from-info-gradient-from to-info-gradient-to"
                  >
                    New Category
                  </button>
                </div>
                <BudgetOverview budgets={budgets} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Bottom Navigation - Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex justify-around p-2 z-50">
        <MobileNavLink
          icon={<LayoutDashboard size={20} />}
          label="Dashboard"
          active={activeTab === 'dashboard'}
          onClick={() => setActiveTab('dashboard')}
        />
        <MobileNavLink
          icon={<Receipt size={20} />}
          label="Billing"
          active={activeTab === 'bills'}
          onClick={() => setActiveTab('bills')}
        />
        <MobileNavLink
          icon={<PieChartIcon size={20} />}
          label="Budgets"
          active={activeTab === 'budgets'}
          onClick={() => setActiveTab('budgets')}
        />
        <MobileNavLink
          icon={<CreditCard size={20} />}
          label="Debt"
          active={activeTab === 'debt'}
          onClick={() => setActiveTab('debt')}
        />
      </nav>

      {/* Modals */}
      {isAddBillModalOpen && (
        <AddBillModal
          categories={budgets.map(b => b.category)}
          onClose={() => setIsAddBillModalOpen(false)}
          onAdd={handleAddBill}
        />
      )}
      {isAddCategoryModalOpen && (
        <AddCategoryModal
          onClose={() => setIsAddCategoryModalOpen(false)}
          onAdd={handleAddCategory}
        />
      )}

      {/* Add Debt Modal */}
      {isAddDebtModalOpen && (
        <AddDebtModal
          onClose={() => setIsAddDebtModalOpen(false)}
          onAdd={handleAddDebt}
        />
      )}

      {/* Bill Detail Panel */}
      <AnimatePresence>
        {selectedBill && (
          <BillDetailPanel
            key={selectedBill.id}
            bill={selectedBill}
            categories={budgets.map(b => b.category)}
            onClose={() => setSelectedBill(null)}
            onEdit={handleEditBill}
            onDelete={handleDeleteBill}
          />
        )}
      </AnimatePresence>

      {/* Debt Detail Panel */}
      <AnimatePresence>
        {selectedDebt && (
          <DebtDetailPanel
            key={selectedDebt.id}
            debt={selectedDebt}
            onClose={() => setSelectedDebt(null)}
            onEdit={handleEditDebt}
            onDelete={handleDeleteDebt}
            onRecordPayment={handleRecordPayment}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function SidebarLink({ icon, label, active, onClick, className }: any) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-xs uppercase tracking-tight",
        active ? "bg-white dark:bg-gray-800 shadow-md text-soft-dark" : "text-soft-text hover:bg-gray-50 dark:hover:bg-gray-800",
        className
      )}
    >
      <div className={cn(
        "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
        active ? "bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white shadow-sm" : "bg-gray-100 dark:bg-gray-700 text-soft-dark"
      )}>
        {icon}
      </div>
      <span>{label}</span>
    </button>
  );
}

function MobileNavLink({ icon, label, active, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all",
        active ? "text-primary-gradient-from" : "text-soft-text"
      )}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-tight">{label}</span>
    </button>
  );
}
