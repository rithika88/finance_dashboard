import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, CalendarRange, ArrowUpRight, ArrowDownLeft } from "lucide-react";

function YearComparison({ transactions }) {
  const currentYear = new Date().getFullYear();
  const lastYear = currentYear - 1;

  const getYearTotals = (year) => {
    const yearTransactions = transactions.filter((t) => t.date?.startsWith(String(year)));
    const income = yearTransactions.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const expenses = yearTransactions.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    return { income, expenses, count: yearTransactions.length };
  };

  const thisYearData = getYearTotals(currentYear);
  const lastYearData = getYearTotals(lastYear);

  const pctChange = (curr, prev) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return Math.round(((curr - prev) / prev) * 100);
  };

  const incomeChange = pctChange(thisYearData.income, lastYearData.income);
  const expenseChange = pctChange(thisYearData.expenses, lastYearData.expenses);

  const ChangeIndicator = ({ value, invertGood }) => {
    const isGood = invertGood ? value <= 0 : value >= 0;
    const Icon = value === 0 ? Minus : value > 0 ? TrendingUp : TrendingDown;
    const color = isGood ? "var(--forest)" : "var(--rust)";
    const bg = isGood ? "var(--forest-tint)" : "var(--rust-tint)";

    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full"
        style={{ color, background: bg }}
      >
        <Icon size={12} />
        {value > 0 ? `+${value}%` : `${value}%`}
      </span>
    );
  };

  if (lastYearData.count === 0 && thisYearData.count === 0) {
    return null;
  }

  return (
    <div className="surface p-5 sm:p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "var(--paper-subtle)" }}>
            <CalendarRange size={16} style={{ color: "var(--brass)" }} />
          </div>
          <div>
            <h3 className="font-semibold text-sm sm:text-base leading-none" style={{ color: "var(--ink)" }}>
              Year-over-Year Comparative Pulse
            </h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--ink-faint)" }}>
              Financial trajectory: {currentYear} relative to {lastYear}
            </p>
          </div>
        </div>
        <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full" style={{ background: "var(--paper-subtle)", color: "var(--ink-soft)" }}>
          YoY Benchmark
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {
            label: "Total Income Flow",
            change: incomeChange,
            invert: false,
            prev: lastYearData.income,
            curr: thisYearData.income,
            icon: ArrowDownLeft,
            themeColor: "var(--forest)",
          },
          {
            label: "Total Expense Outflow",
            change: expenseChange,
            invert: true,
            prev: lastYearData.expenses,
            curr: thisYearData.expenses,
            icon: ArrowUpRight,
            themeColor: "var(--rust)",
          },
        ].map((row, i) => {
          const maxVal = Math.max(row.prev, row.curr, 1);
          const prevPct = Math.round((row.prev / maxVal) * 100);
          const currPct = Math.round((row.curr / maxVal) * 100);

          return (
            <motion.div
              key={row.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl p-4 sm:p-5 border"
              style={{ background: "var(--paper-subtle)", borderColor: "var(--hairline)" }}
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs sm:text-sm font-semibold" style={{ color: "var(--ink)" }}>
                  {row.label}
                </span>
                <ChangeIndicator value={row.change} invertGood={row.invert} />
              </div>

              {/* Side by side comparison amounts */}
              <div className="grid grid-cols-2 gap-4 mb-3">
                <div className="p-2.5 rounded-xl" style={{ background: "var(--paper-surface)" }}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: "var(--ink-faint)" }}>
                    {lastYear}
                  </p>
                  <p className="font-mono text-sm sm:text-base font-semibold tabular" style={{ color: "var(--ink-soft)" }}>
                    ₹{row.prev.toLocaleString()}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl border" style={{ background: "var(--paper-surface)", borderColor: "var(--hairline-strong)" }}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: "var(--ink-faint)" }}>
                    {currentYear}
                  </p>
                  <p className="font-mono text-sm sm:text-base font-semibold tabular" style={{ color: "var(--ink)" }}>
                    ₹{row.curr.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Comparative relative bars */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="w-8 font-mono" style={{ color: "var(--ink-faint)" }}>{lastYear}</span>
                  <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--hairline)" }}>
                    <div className="h-full rounded-full opacity-60" style={{ width: `${prevPct}%`, background: row.themeColor }} />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="w-8 font-mono font-semibold" style={{ color: "var(--ink)" }}>{currentYear}</span>
                  <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--hairline)" }}>
                    <div className="h-full rounded-full" style={{ width: `${currPct}%`, background: row.themeColor }} />
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export default YearComparison;
