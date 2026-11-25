import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, UploadCloud, Download, Search, ArrowUpDown, X, Tag } from "lucide-react";
import TransactionList from "../components/TransactionList";
import TransactionModal from "../components/TransactionModal";
import CsvImportModal from "../components/CsvImportModal";
import { CATEGORIES, CATEGORY_ICON_COMPONENTS } from "../utils/categorize";
import { createTransaction, updateTransaction, deleteTransaction, exportTransactionsToCsv } from "../utils/api";
import { useToast } from "../context/ToastContext";
import { SAMPLE_TRANSACTIONS } from "../utils/sampleData";

function Transactions({ transactions, setTransactions }) {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  // Filters & Search
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [flowType, setFlowType] = useState("all"); // 'all' | 'expense' | 'income'
  const [sortBy, setSortBy] = useState("date-desc"); // 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'

  // Categories present in user transactions
  const availableCategories = useMemo(() => {
    const set = new Set(transactions.map((t) => t.category));
    return ["All", ...CATEGORIES.filter((c) => set.has(c))];
  }, [transactions]);

  // Filtered & Sorted transactions
  const filtered = useMemo(() => {
    return transactions
      .filter((t) => {
        // Search query
        if (search.trim()) {
          const q = search.toLowerCase();
          const matchDesc = t.description?.toLowerCase().includes(q);
          const matchCat = t.category?.toLowerCase().includes(q);
          if (!matchDesc && !matchCat) return false;
        }

        // Category filter
        if (selectedCategory !== "All" && t.category !== selectedCategory) {
          return false;
        }

        // Flow type filter
        if (flowType === "expense" && t.amount >= 0) return false;
        if (flowType === "income" && t.amount < 0) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "date-desc") return new Date(b.date) - new Date(a.date);
        if (sortBy === "date-asc") return new Date(a.date) - new Date(b.date);
        if (sortBy === "amount-desc") return Math.abs(b.amount) - Math.abs(a.amount);
        if (sortBy === "amount-asc") return Math.abs(a.amount) - Math.abs(b.amount);
        return 0;
      });
  }, [transactions, search, selectedCategory, flowType, sortBy]);

  // Totals for filtered set
  const filteredIncome = useMemo(
    () => filtered.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0),
    [filtered]
  );
  const filteredExpenses = useMemo(
    () => filtered.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0),
    [filtered]
  );
  const filteredNet = filteredIncome + filteredExpenses;

  const handleSave = async (transaction) => {
    if (editingTransaction) {
      try {
        const updated = await updateTransaction(editingTransaction.id, transaction);
        setTransactions(transactions.map((t) => (t.id === updated.id ? updated : t)));
      } catch {
        setTransactions(transactions.map((t) => (t.id === transaction.id ? transaction : t)));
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
    setTransactions(transactions.filter((t) => t.id !== id));
    showToast("Transaction removed", "info");
  };

  const handleExport = () => {
    if (filtered.length === 0) {
      showToast("No transactions to export", "info");
      return;
    }
    exportTransactionsToCsv(filtered, `moneta_ledger_${new Date().toISOString().slice(0, 10)}.csv`);
    showToast(`Exported ${filtered.length} transactions to CSV`, "success");
  };

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("All");
    setFlowType("all");
    setSortBy("date-desc");
  };

  const hasActiveFilters = search || selectedCategory !== "All" || flowType !== "all" || sortBy !== "date-desc";

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold" style={{ color: "var(--ink)" }}>
            Ledger & Transactions
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--ink-faint)" }}>
            Comprehensive register of all cash flows, category assignments, and records
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleExport}
            className="btn-secondary px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            title="Download CSV file"
          >
            <Download size={15} />
            Export CSV
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setCsvModalOpen(true)}
            className="btn-secondary px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <UploadCloud size={15} />
            Import
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setEditingTransaction(null);
              setModalOpen(true);
            }}
            className="btn-brass px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus size={16} />
            Add Entry
          </motion.button>
        </div>
      </div>

      {/* Control Bar: Search, Flow Type, Sort */}
      <div className="surface p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--ink-faint)" }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by merchant or keyword..."
              className="field pl-9 py-2 text-xs sm:text-sm"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-black/5"
                style={{ color: "var(--ink-faint)" }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Flow Type Filter Pills */}
          <div className="md:col-span-4 flex rounded-xl p-1 border" style={{ background: "var(--paper-subtle)", borderColor: "var(--hairline)" }}>
            {[
              { id: "all", label: "All Types" },
              { id: "expense", label: "Expenses (-)" },
              { id: "income", label: "Income (+)" },
            ].map((f) => {
              const active = flowType === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setFlowType(f.id)}
                  className="relative flex-1 py-1.5 rounded-lg text-xs font-medium text-center transition-colors z-10"
                  style={{
                    color: active ? "var(--ink)" : "var(--ink-soft)",
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {active && (
                    <motion.div
                      layoutId="flow-type-pill"
                      className="absolute inset-0 rounded-lg -z-10 shadow-sm"
                      style={{ background: "var(--paper-surface)", border: "1px solid var(--hairline)" }}
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Sort Selector */}
          <div className="md:col-span-3 flex items-center gap-2">
            <div className="relative w-full">
              <ArrowUpDown size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--ink-faint)" }} />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="field pl-8 py-2 text-xs sm:text-sm appearance-none cursor-pointer"
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="amount-desc">Highest Amount</option>
                <option value="amount-asc">Lowest Amount</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="p-2 rounded-xl border text-xs whitespace-nowrap hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                style={{ borderColor: "var(--hairline)", color: "var(--rust)" }}
                title="Clear all filters"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Category Pills Carousel */}
        <div className="flex gap-1.5 overflow-x-auto pt-1 pb-1 scrollbar-none items-center">
          <span className="text-[11px] font-semibold uppercase tracking-wider mr-1 flex-shrink-0" style={{ color: "var(--ink-faint)" }}>
            Category:
          </span>
          {availableCategories.map((cat) => {
            const active = selectedCategory === cat;
            const Icon = cat !== "All" ? CATEGORY_ICON_COMPONENTS[cat] || Tag : Tag;
            const count = cat === "All" ? transactions.length : transactions.filter((t) => t.category === cat).length;

            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-all whitespace-nowrap flex-shrink-0"
                style={
                  active
                    ? {
                        background: "var(--ink)",
                        color: "var(--paper)",
                        borderColor: "var(--ink)",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                      }
                    : {
                        background: "var(--paper-surface)",
                        color: "var(--ink-soft)",
                        borderColor: "var(--hairline)",
                      }
                }
              >
                <Icon size={12} />
                <span>{cat}</span>
                <span className={`text-[10px] font-mono px-1 rounded-full ${active ? "bg-white/20" : "bg-black/5 dark:bg-white/5"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs"
        style={{ background: "var(--paper-subtle)", borderColor: "var(--hairline)" }}
      >
        <span style={{ color: "var(--ink-soft)" }}>
          Showing <strong>{filtered.length}</strong> of {transactions.length} records
        </span>

        <div className="flex items-center gap-4 font-mono font-medium">
          <span style={{ color: "var(--forest)" }}>
            In: +₹{filteredIncome.toLocaleString()}
          </span>
          <span>•</span>
          <span style={{ color: "var(--rust)" }}>
            Out: -₹{Math.abs(filteredExpenses).toLocaleString()}
          </span>
          <span>•</span>
          <span style={{ color: filteredNet >= 0 ? "var(--forest)" : "var(--rust)" }}>
            Net: {filteredNet >= 0 ? "+" : "-"}₹{Math.abs(filteredNet).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Main Ledger List */}
      <div className="surface p-5 sm:p-6">
        {transactions.length === 0 ? (
          <div className="text-center py-10 px-4">
            <p className="text-base font-semibold mb-1" style={{ color: "var(--ink)" }}>
              No transactions recorded yet
            </p>
            <p className="text-xs mb-5 max-w-sm mx-auto" style={{ color: "var(--ink-faint)" }}>
              Start tracking by adding an entry, uploading a statement CSV, or loading sample data.
            </p>
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              <button
                onClick={() => {
                  setTransactions(SAMPLE_TRANSACTIONS);
                  showToast("Loaded sample demo transactions!", "success");
                }}
                className="btn-secondary px-4 py-2 rounded-xl text-xs font-semibold"
              >
                Load Demo Ledger
              </button>
              <button
                onClick={() => setCsvModalOpen(true)}
                className="btn-secondary px-4 py-2 rounded-xl text-xs font-semibold"
              >
                Import CSV Statement
              </button>
              <button
                onClick={() => {
                  setEditingTransaction(null);
                  setModalOpen(true);
                }}
                className="btn-brass px-4 py-2 rounded-xl text-xs font-semibold"
              >
                + Add Transaction
              </button>
            </div>
          </div>
        ) : (
          <TransactionList
            transactions={filtered}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
      </div>

      {/* Modals */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTransaction(null);
        }}
        onSave={handleSave}
        editingTransaction={editingTransaction}
      />

      <CsvImportModal
        isOpen={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        onImportSuccess={handleImportSuccess}
      />
    </div>
  );
}

export default Transactions;
