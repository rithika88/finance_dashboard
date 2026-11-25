import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Package, TrendingUp, Activity, ArrowUpRight, PieChart as PieIcon } from "lucide-react";
import { CATEGORY_COLORS, CATEGORY_ICON_COMPONENTS } from "../utils/categorize";
import AnalyticsInsights from "../components/AnalyticsInsights";
import YearComparison from "../components/YearComparison";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  AreaChart, Area, CartesianGrid, Legend
} from "recharts";

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div
        className="p-3 rounded-xl border text-xs shadow-xl"
        style={{
          background: "var(--ink)",
          borderColor: "var(--hairline-strong)",
          color: "var(--paper)",
        }}
      >
        <p className="font-semibold mb-1.5 font-mono">{label}</p>
        <div className="space-y-1">
          {payload.map((entry, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 opacity-80">
                <span className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
                {entry.name}:
              </span>
              <span className="font-mono font-semibold tabular">
                ₹{Number(entry.value).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

function Analytics({ transactions }) {
  const [trendView, setTrendView] = useState("both"); // 'both' | 'income' | 'expenses'

  const expenses = useMemo(
    () => transactions.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0),
    [transactions]
  );
  const expenseCount = useMemo(
    () => transactions.filter((t) => t.amount < 0).length || 1,
    [transactions]
  );
  const avgExpense = Math.round(Math.abs(expenses) / expenseCount);
  const largestExpense = transactions.length
    ? Math.abs(Math.min(...transactions.map((t) => t.amount)))
    : 0;

  const categoryTotals = useMemo(() => {
    return transactions.filter((t) => t.amount < 0).reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Math.abs(t.amount);
      return acc;
    }, {});
  }, [transactions]);

  const pieData = useMemo(() => {
    return Object.entries(categoryTotals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [categoryTotals]);

  // Day of week map
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dayMap = {};
  dayNames.forEach((d) => (dayMap[d] = 0));
  transactions
    .filter((t) => t.amount < 0)
    .forEach((t) => {
      const day = dayNames[new Date(t.date).getDay()];
      if (day) dayMap[day] += Math.abs(t.amount);
    });
  const dayData = dayNames.map((d) => ({ day: d, amount: dayMap[d] }));
  const maxDayAmount = Math.max(...dayData.map((d) => d.amount));
  const peakDayObj = dayData.find((d) => d.amount === maxDayAmount && maxDayAmount > 0);

  // Monthly trend: income vs expenses over last 6 months
  const monthMap = {};
  transactions.forEach((t) => {
    const month = t.date?.slice(0, 7);
    if (!month) return;
    if (!monthMap[month]) monthMap[month] = { month, income: 0, expenses: 0 };
    if (t.amount > 0) monthMap[month].income += t.amount;
    else monthMap[month].expenses += Math.abs(t.amount);
  });
  const monthlyData = Object.values(monthMap)
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-6)
    .map((m) => ({
      ...m,
      label: new Date(m.month + "-01").toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
    }));

  // Top 5 categories comparison
  const top5Categories = pieData.slice(0, 5).map((p) => p.name);
  const last3Months = [...new Set(transactions.map((t) => t.date?.slice(0, 7)))]
    .filter(Boolean)
    .sort()
    .slice(-3);

  const categoryTrendData = last3Months.map((month) => {
    const entry = { month: new Date(month + "-01").toLocaleDateString("en-US", { month: "short" }) };
    top5Categories.forEach((cat) => {
      entry[cat] = transactions
        .filter((t) => t.date?.slice(0, 7) === month && t.category === cat && t.amount < 0)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    });
    return entry;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-semibold" style={{ color: "var(--ink)" }}>
          Financial Analytics & Intelligence
        </h1>
        <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--ink-faint)" }}>
          Quantitative performance metrics, cadence indicators, and AI diagnostics
        </p>
      </div>

      {/* AI Structured Diagnostics */}
      <AnalyticsInsights />

      {/* Year-over-Year Comparative Pulse */}
      <YearComparison transactions={transactions} />

      {/* 4 Metric KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Transactions", value: transactions.length, raw: true, icon: Activity, color: "var(--brass-strong)" },
          { label: "Avg Outflow Ticket", value: `₹${avgExpense.toLocaleString()}`, icon: ArrowUpRight, color: "var(--rust)" },
          { label: "Peak Single Expense", value: `₹${largestExpense.toLocaleString()}`, icon: TrendingUp, color: "var(--rust)" },
          { label: "Active Categories", value: `${pieData.length} types`, icon: PieIcon, color: "var(--forest)" },
        ].map((item, i) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.05 }}
              whileHover={{ y: -2 }}
              className="surface surface-interactive p-4 sm:p-5"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--ink-faint)" }}>
                  {item.label}
                </span>
                <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: "var(--paper-subtle)" }}>
                  <Icon size={13} style={{ color: item.color }} />
                </div>
              </div>
              <p className="text-lg sm:text-xl font-display font-semibold tabular" style={{ color: "var(--ink)" }}>
                {item.value}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Monthly Trend Area Chart */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="surface p-5 sm:p-6 min-w-0"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h3 className="font-semibold text-base sm:text-lg" style={{ color: "var(--ink)" }}>
              Monthly Cash Flow Trajectory
            </h3>
            <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
              Inflow vs Outflow velocity over the past 6 months
            </p>
          </div>

          {/* Toggle pills */}
          <div className="flex rounded-xl p-1 border self-start sm:self-auto text-xs" style={{ background: "var(--paper-subtle)", borderColor: "var(--hairline)" }}>
            {[
              { id: "both", label: "Combined" },
              { id: "income", label: "Income Only" },
              { id: "expenses", label: "Expenses Only" },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setTrendView(v.id)}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  trendView === v.id ? "bg-white dark:bg-black/40 shadow-xs font-semibold" : ""
                }`}
                style={{ color: trendView === v.id ? "var(--ink)" : "var(--ink-soft)" }}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {monthlyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2F6A50" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#2F6A50" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#BA4E36" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#BA4E36" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--hairline)" opacity={0.6} />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "var(--ink-faint)", fontSize: 11 }} />
              <YAxis hide />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
              {(trendView === "both" || trendView === "income") && (
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="#2F6A50"
                  fill="url(#incomeGrad)"
                  strokeWidth={2.5}
                  name="Income"
                  animationDuration={800}
                />
              )}
              {(trendView === "both" || trendView === "expenses") && (
                <Area
                  type="monotone"
                  dataKey="expenses"
                  stroke="#BA4E36"
                  fill="url(#expenseGrad)"
                  strokeWidth={2.5}
                  name="Expenses"
                  animationDuration={800}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="py-14 text-center text-xs" style={{ color: "var(--ink-faint)" }}>
            No monthly cash flow data available yet. Record income or expense transactions to populate the timeline.
          </div>
        )}
      </motion.div>

      {/* Category Multi-Month Comparison Bar Chart */}
      {last3Months.length > 1 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="surface p-5 sm:p-6 min-w-0"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-base sm:text-lg" style={{ color: "var(--ink)" }}>
                Category Spend Evolution
              </h3>
              <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                Comparing top expense buckets across recent months
              </p>
            </div>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full" style={{ background: "var(--paper-subtle)", color: "var(--ink-soft)" }}>
              Top 5 Categories
            </span>
          </div>

          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={categoryTrendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--hairline)" opacity={0.6} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "var(--ink-faint)", fontSize: 12 }} />
              <YAxis hide />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              {top5Categories.map((cat) => (
                <Bar
                  key={cat}
                  dataKey={cat}
                  fill={CATEGORY_COLORS[cat] || "#a3a3a3"}
                  radius={[5, 5, 0, 0]}
                  animationDuration={700}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      )}

      {/* Two-Column Grid: Spending Breakdown + Day of Week */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Spending Breakdown List */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-base" style={{ color: "var(--ink)" }}>
                Spending Allocation
              </h3>
              <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                Total cumulative expense by category
              </p>
            </div>
            <span className="text-xs font-mono tabular" style={{ color: "var(--ink-soft)" }}>
              Total: ₹{Math.abs(expenses).toLocaleString()}
            </span>
          </div>

          {pieData.length === 0 ? (
            <p className="text-sm py-6 text-center" style={{ color: "var(--ink-faint)" }}>
              No expenses recorded yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {pieData.map((entry, i) => {
                const Icon = CATEGORY_ICON_COMPONENTS[entry.name] || Package;
                const color = CATEGORY_COLORS[entry.name] || "#a3a3a3";
                const pct = Math.abs(expenses) > 0 ? (entry.value / Math.abs(expenses)) * 100 : 0;

                return (
                  <div key={i}>
                    <div className="flex justify-between items-center mb-1 text-xs">
                      <span className="flex items-center gap-1.5 font-medium" style={{ color: "var(--ink)" }}>
                        <div className="w-5 h-5 rounded-md flex items-center justify-center" style={{ background: `${color}20` }}>
                          <Icon size={12} style={{ color }} />
                        </div>
                        {entry.name}
                      </span>
                      <span className="font-mono tabular" style={{ color: "var(--ink-soft)" }}>
                        ₹{entry.value.toLocaleString()} <span className="text-[11px] opacity-75">({Math.round(pct)}%)</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--paper-subtle)" }}>
                      <motion.div
                        className="h-full rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                        style={{ background: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Day of Week Spend Cadence */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.06 }} className="surface p-5 sm:p-6 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-base" style={{ color: "var(--ink)" }}>
                Cadence by Day of Week
              </h3>
              <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                Aggregate outflow concentration
              </p>
            </div>
            {peakDayObj && (
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                style={{ background: "var(--brass-tint)", color: "var(--brass-strong)" }}
              >
                Peak: {peakDayObj.day}
              </span>
            )}
          </div>

          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={dayData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "var(--ink-faint)", fontSize: 12 }} />
              <YAxis hide />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="amount" radius={[6, 6, 0, 0]} barSize={26} animationDuration={700}>
                {dayData.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.amount === maxDayAmount && maxDayAmount > 0 ? "var(--brass)" : "var(--hairline-strong)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </div>
  );
}

export default Analytics;
