import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pencil, Trash2, Package, Check, X, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { CATEGORY_ICON_COMPONENTS, CATEGORY_COLORS } from "../utils/categorize";

function formatDisplayDate(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return dateStr;

  const txDate = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (txDate.getTime() === today.getTime()) return "Today";
  if (txDate.getTime() === yesterday.getTime()) return "Yesterday";

  return txDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function TransactionList({ transactions, onEdit, onDelete, limit }) {
  const [deletingId, setDeletingId] = useState(null);
  const data = limit ? transactions.slice(0, limit) : transactions;

  if (data.length === 0) {
    return (
      <div className="text-center py-12 px-4">
        <div
          className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center mb-3"
          style={{ background: "var(--paper-subtle)" }}
        >
          <Package size={22} style={{ color: "var(--ink-faint)" }} />
        </div>
        <p className="text-sm font-semibold mb-1" style={{ color: "var(--ink)" }}>
          No transactions found
        </p>
        <p className="text-xs max-w-sm mx-auto" style={{ color: "var(--ink-faint)" }}>
          No entries match your current period or filter. Click "+ Add Transaction" or import a statement.
        </p>
      </div>
    );
  }

  const handleDeleteClick = (id) => {
    if (deletingId === id) {
      onDelete(id);
      setDeletingId(null);
    } else {
      setDeletingId(id);
      setTimeout(() => {
        setDeletingId((curr) => (curr === id ? null : curr));
      }, 4000);
    }
  };

  return (
    <div className="divide-y" style={{ borderColor: "var(--hairline)" }}>
      <AnimatePresence initial={false}>
        {data.map((t, i) => {
          const Icon = CATEGORY_ICON_COMPONENTS[t.category] || Package;
          const chipColor = CATEGORY_COLORS[t.category] || "#a3a3a3";
          const isExpense = t.amount < 0;
          const isConfirming = deletingId === t.id;

          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -16, transition: { duration: 0.2 } }}
              transition={{ duration: 0.22, delay: Math.min(i * 0.02, 0.2) }}
              className="flex items-center justify-between py-3.5 px-1 group transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.015] rounded-xl"
            >
              {/* Left side: Icon + Title + Meta */}
              <div className="flex items-center gap-3.5 min-w-0 pr-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105"
                  style={{
                    background: `${chipColor}18`,
                    border: `1px solid ${chipColor}33`,
                  }}
                >
                  <Icon size={18} style={{ color: chipColor }} />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate leading-snug" style={{ color: "var(--ink)" }}>
                    {t.description}
                  </p>
                  <div className="flex items-center gap-2 text-xs mt-0.5" style={{ color: "var(--ink-faint)" }}>
                    <span className="font-mono text-[11px]">{formatDisplayDate(t.date)}</span>
                    <span>•</span>
                    <span
                      className="px-1.5 py-0.2 rounded text-[11px] font-medium"
                      style={{ background: `${chipColor}15`, color: chipColor }}
                    >
                      {t.category}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right side: Amount + Actions */}
              <div className="flex items-center gap-3 flex-shrink-0">
                <div className="text-right">
                  <p
                    className="font-semibold text-sm sm:text-base font-mono tabular flex items-center justify-end gap-0.5"
                    style={{ color: isExpense ? "var(--rust)" : "var(--forest)" }}
                  >
                    {isExpense ? (
                      <ArrowUpRight size={13} className="opacity-75 inline" />
                    ) : (
                      <ArrowDownLeft size={13} className="opacity-75 inline" />
                    )}
                    {isExpense ? "-" : "+"}₹{Math.abs(t.amount).toLocaleString()}
                  </p>
                </div>

                {/* Edit & Delete Action Buttons */}
                <div className="flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                  {!isConfirming ? (
                    <>
                      <button
                        onClick={() => onEdit(t)}
                        className="p-1.5 rounded-lg border transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                        style={{ borderColor: "var(--hairline)", color: "var(--ink-soft)" }}
                        title="Edit entry"
                        aria-label="Edit entry"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(t.id)}
                        className="p-1.5 rounded-lg border transition-colors hover:bg-red-500/10 hover:border-red-400"
                        style={{ borderColor: "var(--hairline)", color: "var(--ink-faint)" }}
                        title="Delete entry"
                        aria-label="Delete entry"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDeleteClick(t.id)}
                        className="px-2 py-1 rounded-lg text-xs font-semibold bg-red-600 text-white flex items-center gap-1 shadow-sm"
                        title="Confirm delete"
                      >
                        <Check size={12} /> Delete?
                      </button>
                      <button
                        onClick={() => setDeletingId(null)}
                        className="p-1 rounded-lg border text-xs"
                        style={{ borderColor: "var(--hairline)", color: "var(--ink-soft)" }}
                        title="Cancel"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export default TransactionList;
