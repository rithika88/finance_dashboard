import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Plus, UploadCloud, Search, ArrowRight, ShieldCheck, AlertCircle, TrendingUp, Sparkles } from "lucide-react";
import StatsCards from "../components/StatsCards";
import TransactionList from "../components/TransactionList";
import TransactionModal from "../components/TransactionModal";
import CsvImportModal from "../components/CsvImportModal";
import PeriodFilter from "../components/PeriodFilter";
import AIInsights from "../components/AIInsights";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { CATEGORY_COLORS } from "../utils/categorize";
import { filterByPeriod } from "../utils/dateFilters";
import { createTransaction, updateTransaction, deleteTransaction } from "../utils/api";
import { SAMPLE_TRANSACTIONS } from "../utils/sampleData";
import { useToast } from "../context/ToastContext";

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getFormattedDate() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function Dashboard({ transactions, setTransactions, user }) {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [period, setPeriod] = useState("month");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(null);

  const filteredByPeriod = useMemo(() => filterByPeriod(transactions, period), [transactions, period]);

  const filteredTransactions = useMemo(() => {
    if (!searchQuery.trim()) return filteredByPeriod;
    const q = searchQuery.toLowerCase();
    return filteredByPeriod.filter(
      (t) =>
        t.description?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q)
    );
  }, [filteredByPeriod, searchQuery]);

  const total = useMemo(() => filteredByPeriod.reduce((sum, t) => sum + t.amount, 0), [filteredByPeriod]);
  const income = useMemo(() => filteredByPeriod.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0), [filteredByPeriod]);
  const expenses = useMemo(() => filteredByPeriod.filter(t => t.amount < 0).reduce((sum, t) => sum + t.amount, 0), [filteredByPeriod]);

  const rawExpensePct = income > 0 ? (Math.abs(expenses) / income) * 100 : 0;
  const expensePct = Math.min(rawExpensePct, 100);
  const expensePctDisplay = rawExpensePct > 0 && rawExpensePct < 1 ? "<1" : Math.round(rawExpensePct);

  // Category totals for pie chart
  const categoryTotals = useMemo(() => {
    return filteredByPeriod.filter(t => t.amount < 0).reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Math.abs(t.amount);
      return acc;
    }, {});
  }, [filteredByPeriod]);

  const pieData = useMemo(() => {
    return Object.entries(categoryTotals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [categoryTotals]);

  const handleSave = async (transaction) => {
    if (editingTransaction) {
      try {
        const updated = await updateTransaction(editingTransaction.id, transaction);
        setTransactions(transactions.map(t => t.id === updated.id ? updated : t));
      } catch {
        setTransactions(transactions.map(t => t.id === transaction.id ? transaction : t));
      }
    } else {
      try {
        const created = await createTransaction(transaction);
        setTransactions([created, ...transactions]);
      } catch {
        setTransactions([transaction, ...transactions]);
      }
    }
    setEditingTransaction(null);
  };

  const handleImportSuccess = (newTransactions) => {
    setTransactions((prev) => [...newTransactions, ...prev]);
  };

  const handleEdit = (t) => {
    setEditingTransaction(t);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      await deleteTransaction(id);
    } catch {}
    setTransactions(transactions.filter(t => t.id !== id));
  };

  // Health budget indicator
  const budgetStatus = rawExpensePct <= 65
    ? { label: "Healthy Budget", color: "var(--forest)", bg: "var(--forest-tint)", icon: ShieldCheck, desc: "Spending well within cashflow" }
    : rawExpensePct <= 85
    ? { label: "Moderate Outflow", color: "var(--brass-strong)", bg: "var(--brass-tint)", icon: TrendingUp, desc: "Watch variable expenses" }
    : { label: "High Spend Warning", color: "var(--rust)", bg: "var(--rust-tint)", icon: AlertCircle, desc: "Expenses exceeding target threshold" };

  const BudgetIcon = budgetStatus.icon;

  return (
    <div className="space-y-6">
      {/* Top Welcome Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: "var(--paper-subtle)", color: "var(--ink-soft)" }}>
              Personal Ledger
            </span>
            <span className="text-xs" style={{ color: "var(--ink-faint)" }}>•</span>
            <span className="text-xs font-mono" style={{ color: "var(--ink-faint)" }}>{getFormattedDate()}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold mt-1" style={{ color: "var(--ink)" }}>
            {getTimeGreeting()}, {user?.name?.split(" ")[0] || "User"}
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--ink-soft)" }}>
            You have <strong className="font-semibold text-ink">{filteredByPeriod.length} transactions</strong> recorded in this period.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setCsvModalOpen(true)}
            className="btn-secondary px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap"
          >
            <UploadCloud size={16} />
            Import Statement
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => { setEditingTransaction(null); setModalOpen(true); }}
            className="btn-brass px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap"
          >
            <Plus size={16} />
            Add Transaction
          </motion.button>
        </div>
      </div>

      {/* Period Selector Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
        <PeriodFilter period={period} setPeriod={setPeriod} />
        <div className="text-xs text-right hidden sm:block" style={{ color: "var(--ink-faint)" }}>
          Showing entries for selected window
        </div>
      </div>

      {/* KPI Stats Cards */}
      <StatsCards total={total} income={income} expenses={expenses} count={filteredByPeriod.length} />

      {/* AI Financial Copilot */}
      <AIInsights />

      {/* Empty State Onboarding if no transactions yet */}
      {transactions.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface p-6 sm:p-8 text-center"
          style={{ borderStyle: "dashed" }}
        >
          <div
            className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center mb-3"
            style={{ background: "var(--brass-tint)" }}
          >
            <Sparkles size={22} style={{ color: "var(--brass-strong)" }} />
          </div>
          <h3 className="font-display font-semibold text-lg mb-1" style={{ color: "var(--ink)" }}>
            Welcome to Your Financial Ledger
          </h3>
          <p className="text-xs sm:text-sm max-w-md mx-auto mb-5" style={{ color: "var(--ink-faint)" }}>
            Your ledger is currently empty. Record your first transaction, upload a bank statement CSV, or load realistic demo data to explore the charts and AI insights.
          </p>
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            <button
              onClick={() => {
                setTransactions(SAMPLE_TRANSACTIONS);
                showToast("Sample ledger loaded with 15 transactions!", "success");
              }}
              className="btn-secondary px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <Sparkles size={14} style={{ color: "var(--brass-strong)" }} />
              Load Demo Ledger
            </button>
            <button
              onClick={() => setCsvModalOpen(true)}
              className="btn-secondary px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <UploadCloud size={14} />
              Import CSV Statement
            </button>
            <button
              onClick={() => {
                setEditingTransaction(null);
                setModalOpen(true);
              }}
              className="btn-brass px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <Plus size={14} />
              + Add Transaction
            </button>
          </div>
        </motion.div>
      )}

      {/* Visual Analytics Row: Category Donut + Budget Health Meter */}
      {filteredByPeriod.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Spending by Category Donut */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="surface p-5 sm:p-6 lg:col-span-6 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="font-semibold text-sm sm:text-base" style={{ color: "var(--ink)" }}>
                  Spending by Category
                </p>
                <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                  Distribution of total outflows
                </p>
              </div>
              <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full" style={{ background: "var(--paper-subtle)", color: "var(--ink-soft)" }}>
                {pieData.length} categories
              </span>
            </div>

            {pieData.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                {/* Donut chart */}
                <div className="sm:col-span-6 relative h-48 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={54}
                        outerRadius={78}
                        dataKey="value"
                        paddingAngle={3}
                        animationDuration={650}
                        onMouseEnter={(_, index) => setActiveCategoryIndex(index)}
                        onMouseLeave={() => setActiveCategoryIndex(null)}
                      >
                        {pieData.map((entry, i) => (
                          <Cell
                            key={i}
                            fill={CATEGORY_COLORS[entry.name] || "#a3a3a3"}
                            stroke={activeCategoryIndex === i ? "var(--ink)" : "transparent"}
                            strokeWidth={activeCategoryIndex === i ? 2 : 1}
                            style={{ outline: "none", cursor: "pointer" }}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v) => `₹${Number(v).toLocaleString()}`}
                        contentStyle={{
                          background: "var(--ink)",
                          border: "none",
                          borderRadius: 10,
                          color: "var(--paper)",
                          fontSize: 12,
                          boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  {/* Centered label inside donut hole */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--ink-faint)" }}>
                      Total Outflow
                    </span>
                    <span className="text-sm font-display font-semibold tabular" style={{ color: "var(--ink)" }}>
                      ₹{Math.abs(expenses).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Top categories breakdown list */}
                <div className="sm:col-span-6 space-y-2 max-h-48 overflow-y-auto pr-1">
                  {pieData.slice(0, 5).map((entry, idx) => {
                    const pct = Math.abs(expenses) > 0 ? Math.round((entry.value / Math.abs(expenses)) * 100) : 0;
                    const color = CATEGORY_COLORS[entry.name] || "#a3a3a3";
                    const isHovered = activeCategoryIndex === idx;

                    return (
                      <div
                        key={entry.name}
                        onMouseEnter={() => setActiveCategoryIndex(idx)}
                        onMouseLeave={() => setActiveCategoryIndex(null)}
                        className={`p-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between ${
                          isHovered ? "bg-black/5 dark:bg-white/5" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: color }} />
                          <span className="font-medium truncate" style={{ color: "var(--ink)" }}>{entry.name}</span>
                        </div>
                        <div className="text-right flex items-center gap-2 flex-shrink-0">
                          <span className="font-mono tabular font-medium" style={{ color: "var(--ink)" }}>
                            ₹{entry.value.toLocaleString()}
                          </span>
                          <span className="text-[10px] font-mono" style={{ color: "var(--ink-faint)" }}>
                            {pct}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs" style={{ color: "var(--ink-faint)" }}>
                No expense entries found in this period.
              </div>
            )}
          </motion.div>

          {/* Expenses vs Income Budget Meter */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.12 }}
            className="surface p-5 sm:p-6 lg:col-span-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="font-semibold text-sm sm:text-base" style={{ color: "var(--ink)" }}>
                    Cash Flow & Burn Rate
                  </p>
                  <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                    Inflow absorption vs savings reserve
                  </p>
                </div>
                <div
                  className="px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1.5"
                  style={{ background: budgetStatus.bg, color: budgetStatus.color }}
                >
                  <BudgetIcon size={13} />
                  <span>{budgetStatus.label}</span>
                </div>
              </div>

              {/* Progress Bar Container */}
              <div className="space-y-2 mb-6">
                <div className="flex justify-between items-baseline text-xs">
                  <span style={{ color: "var(--ink-soft)" }}>Burn of Total Income</span>
                  <span className="font-mono font-semibold tabular text-sm" style={{ color: "var(--ink)" }}>
                    {expensePctDisplay}%
                  </span>
                </div>

                {/* Meter bar */}
                <div className="h-3.5 rounded-full overflow-hidden p-0.5 border" style={{ background: "var(--paper-subtle)", borderColor: "var(--hairline)" }}>
                  <motion.div
                    className="h-full rounded-full transition-all"
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(expensePct, 100)}%` }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      background:
                        rawExpensePct > 90
                          ? "linear-gradient(90deg, #E57B64, #BA4E36)"
                          : rawExpensePct > 70
                          ? "linear-gradient(90deg, #E2B86E, #9F7324)"
                          : "linear-gradient(90deg, #6FC098, #2F6A50)",
                    }}
                  />
                </div>

                <div className="flex justify-between text-[11px]" style={{ color: "var(--ink-faint)" }}>
                  <span>0%</span>
                  <span>50% Target</span>
                  <span>100% Limit</span>
                </div>
              </div>
            </div>

            {/* Income and Expense Comparison Footer */}
            <div className="grid grid-cols-2 gap-3 pt-3" style={{ borderTop: "1px dashed var(--hairline)" }}>
              <div className="p-3 rounded-xl" style={{ background: "var(--paper-subtle)" }}>
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: "var(--ink-faint)" }}>
                  Inflow
                </p>
                <p className="font-mono font-semibold text-sm sm:text-base tabular" style={{ color: "var(--forest)" }}>
                  ₹{income.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: "var(--paper-subtle)" }}>
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: "var(--ink-faint)" }}>
                  Outflow
                </p>
                <p className="font-mono font-semibold text-sm sm:text-base tabular" style={{ color: "var(--rust)" }}>
                  ₹{Math.abs(expenses).toLocaleString()}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Recent Transactions Surface */}
      <div className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="font-semibold text-base sm:text-lg leading-tight" style={{ color: "var(--ink)" }}>
              Recent Transactions
            </h3>
            <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
              Showing latest ledger records
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick search input */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--ink-faint)" }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search description..."
                className="field pl-8 py-1.5 text-xs w-44 sm:w-56"
              />
            </div>

            <Link
              to="/transactions"
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 whitespace-nowrap"
              style={{
                borderColor: "var(--hairline)",
                background: "var(--paper-subtle)",
                color: "var(--brass-strong)",
              }}
            >
              <span>View All</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <TransactionList
          transactions={filteredTransactions}
          onEdit={handleEdit}
          onDelete={handleDelete}
          limit={7}
        />
      </div>

      {/* Transaction Modal (Add/Edit) */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTransaction(null); }}
        onSave={handleSave}
        editingTransaction={editingTransaction}
      />

      {/* CSV Bank Statement Import Modal */}
      <CsvImportModal
        isOpen={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        onImportSuccess={handleImportSuccess}
      />
    </div>
  );
}

export default Dashboard;
