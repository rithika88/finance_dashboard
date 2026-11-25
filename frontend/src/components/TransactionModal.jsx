import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Tag, Check, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { CATEGORIES, CATEGORY_ICON_COMPONENTS, CATEGORY_COLORS } from "../utils/categorize";
import { categorizeDescription, submitFeedback } from "../utils/api";
import { useToast } from "../context/ToastContext";

const QUICK_AMOUNTS = [100, 500, 1000, 2000, 5000];
const QUICK_MERCHANTS = ["Swiggy", "Zomato", "Uber", "Amazon", "Grocery", "Electricity", "Netflix", "Salary"];

function TransactionModal({ isOpen, onClose, onSave, editingTransaction }) {
  const { showToast } = useToast();
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [suggested, setSuggested] = useState(null);
  const [shake, setShake] = useState(false);
  const debounceRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      if (editingTransaction) {
        setType(editingTransaction.amount < 0 ? "expense" : "income");
        setAmount(String(Math.abs(editingTransaction.amount)));
        setCategory(editingTransaction.category || "Food");
        setDescription(editingTransaction.description || "");
        setDate(editingTransaction.date || new Date().toISOString().slice(0, 10));
      } else {
        setType("expense");
        setAmount("");
        setCategory("Food");
        setDescription("");
        setDate(new Date().toISOString().slice(0, 10));
      }
      setSuggested(null);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [editingTransaction, isOpen]);

  useEffect(() => {
    if (!description || description.trim().length < 3 || type === "income") {
      setSuggested(null);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      categorizeDescription(description)
        .then((data) => {
          if (data.category && CATEGORIES.includes(data.category)) {
            setSuggested(data.category);
          }
        })
        .catch(() => {});
    }, 450);
    return () => clearTimeout(debounceRef.current);
  }, [description, type]);

  const applySuggestion = () => {
    if (suggested) {
      setCategory(suggested);
      showToast(`Category set to ${suggested}`, "info");
      setSuggested(null);
    }
  };

  const handleQuickAdd = (inc) => {
    const current = Number(amount) || 0;
    setAmount(String(current + inc));
  };

  const handleSave = () => {
    const num = Number(amount);
    if (!num || num <= 0 || !description.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      showToast("Please enter a valid amount and description", "error");
      return;
    }

    if (type === "expense") {
      submitFeedback(description, category).catch(() => {});
    }

    onSave({
      id: editingTransaction?.id || Date.now(),
      amount: type === "expense" ? -Math.abs(num) : Math.abs(num),
      category: type === "income" ? "Income" : category,
      description: description.trim(),
      date,
    });
    showToast(editingTransaction ? "Transaction updated" : "Transaction added to ledger", "success");
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      handleSave();
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  const setRelativeDate = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() - offsetDays);
    setDate(d.toISOString().slice(0, 10));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ background: "rgba(14, 23, 19, 0.65)", backdropFilter: "blur(4px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onKeyDown={handleKeyDown}
        >
          <motion.div
            className="surface p-6 sm:p-7 w-full max-w-lg max-h-[92vh] overflow-y-auto"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0, x: shake ? [0, -8, 8, -6, 6, 0] : 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="text-lg font-display font-semibold" style={{ color: "var(--ink)" }}>
                  {editingTransaction ? "Edit Transaction" : "New Transaction"}
                </h2>
                <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                  Record an inflow or outflow entry in your ledger
                </p>
              </div>
              <button
                onClick={onClose}
                className="icon-btn-hover p-1.5 rounded-lg"
                style={{ color: "var(--ink-faint)" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Inflow / Outflow Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl mb-5" style={{ background: "var(--paper-subtle)" }}>
              <button
                type="button"
                onClick={() => setType("expense")}
                className="relative py-2.5 rounded-lg font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors z-10"
                style={{
                  color: type === "expense" ? "#FFFFFF" : "var(--ink-soft)",
                }}
              >
                {type === "expense" && (
                  <motion.div
                    layoutId="type-active"
                    className="absolute inset-0 rounded-lg -z-10 shadow-sm"
                    style={{ background: "var(--rust)" }}
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
                <ArrowUpRight size={15} />
                Expense (Outflow)
              </button>
              <button
                type="button"
                onClick={() => {
                  setType("income");
                  setCategory("Income");
                }}
                className="relative py-2.5 rounded-lg font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors z-10"
                style={{
                  color: type === "income" ? "#FFFFFF" : "var(--ink-soft)",
                }}
              >
                {type === "income" && (
                  <motion.div
                    layoutId="type-active"
                    className="absolute inset-0 rounded-lg -z-10 shadow-sm"
                    style={{ background: "var(--forest)" }}
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
                <ArrowDownLeft size={15} />
                Income (Inflow)
              </button>
            </div>

            {/* Big Amount Input */}
            <div className="mb-4">
              <label className="text-xs font-semibold uppercase tracking-wider block mb-1.5" style={{ color: "var(--ink-soft)" }}>
                Amount
              </label>
              <div className="relative flex items-center">
                <span
                  className="absolute left-4 text-2xl font-mono font-semibold"
                  style={{ color: type === "expense" ? "var(--rust)" : "var(--forest)" }}
                >
                  ₹
                </span>
                <input
                  ref={inputRef}
                  type="number"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="field pl-11 pr-4 py-3.5 text-2xl font-mono font-semibold tabular"
                  style={{
                    color: type === "expense" ? "var(--rust)" : "var(--forest)",
                  }}
                />
              </div>

              {/* Quick increment chips */}
              <div className="flex gap-1.5 mt-2 flex-wrap">
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickAdd(amt)}
                    className="px-2.5 py-1 rounded-lg text-xs font-mono font-medium border transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                    style={{
                      background: "var(--paper-subtle)",
                      borderColor: "var(--hairline)",
                      color: "var(--ink-soft)",
                    }}
                  >
                    +₹{amt.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Description Input */}
            <div className="mb-4">
              <label className="text-xs font-semibold uppercase tracking-wider block mb-1.5" style={{ color: "var(--ink-soft)" }}>
                Description / Merchant
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Swiggy, Uber, Rent, Netflix"
                className="field"
              />

              {/* Quick merchant tags */}
              <div className="flex gap-1 mt-2 flex-wrap">
                {QUICK_MERCHANTS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDescription(m)}
                    className="px-2 py-0.5 rounded-md text-[11px] hover:opacity-80 transition-opacity"
                    style={{ background: "var(--brass-tint)", color: "var(--brass-strong)" }}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {/* AI Category Suggestion Pill */}
              <AnimatePresence>
                {suggested && suggested !== category && type === "expense" && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: -4, height: 0 }}
                    className="mt-2"
                  >
                    <button
                      type="button"
                      onClick={applySuggestion}
                      className="w-full flex items-center justify-between p-2 rounded-xl text-xs border transition-transform hover:scale-[1.01]"
                      style={{
                        background: "var(--brass-tint)",
                        borderColor: "var(--brass)",
                        color: "var(--brass-strong)",
                      }}
                    >
                      <span className="flex items-center gap-1.5 font-medium">
                        <Sparkles size={13} />
                        ML predicts: <strong>{suggested}</strong>
                      </span>
                      <span className="underline font-semibold text-[11px]">Apply Category →</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Category Selector (If Expense) */}
            {type === "expense" && (
              <div className="mb-4">
                <label className="text-xs font-semibold uppercase tracking-wider block mb-1.5" style={{ color: "var(--ink-soft)" }}>
                  Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-1 border rounded-xl" style={{ borderColor: "var(--hairline)", background: "var(--paper-subtle)" }}>
                  {CATEGORIES.filter((c) => c !== "Income").map((c) => {
                    const Icon = CATEGORY_ICON_COMPONENTS[c] || Tag;
                    const chipColor = CATEGORY_COLORS[c] || "#a3a3a3";
                    const isSelected = category === c;

                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategory(c)}
                        className={`flex items-center gap-2 p-2 rounded-lg text-xs font-medium border text-left transition-all ${
                          isSelected ? "shadow-sm" : ""
                        }`}
                        style={{
                          background: isSelected ? "var(--paper-surface)" : "transparent",
                          borderColor: isSelected ? chipColor : "transparent",
                          color: isSelected ? "var(--ink)" : "var(--ink-soft)",
                        }}
                      >
                        <div
                          className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
                          style={{ background: `${chipColor}20` }}
                        >
                          <Icon size={12} style={{ color: chipColor }} />
                        </div>
                        <span className="truncate">{c}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Date Picker */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider block" style={{ color: "var(--ink-soft)" }}>
                  Date
                </label>
                <div className="flex gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setRelativeDate(0)}
                    className="hover:underline"
                    style={{ color: "var(--brass-strong)" }}
                  >
                    Today
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setRelativeDate(1)}
                    className="hover:underline"
                    style={{ color: "var(--brass-strong)" }}
                  >
                    Yesterday
                  </button>
                </div>
              </div>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="field font-mono"
              />
            </div>

            {/* Bottom Actions */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors"
                style={{ border: "1px solid var(--hairline)", color: "var(--ink-soft)" }}
              >
                Cancel
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleSave}
                className="btn-brass flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Check size={16} />
                Save Entry
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default TransactionModal;
