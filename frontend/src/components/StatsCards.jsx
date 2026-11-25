import { motion } from "framer-motion";
import { Wallet, ArrowDownLeft, ArrowUpRight, PiggyBank } from "lucide-react";
import { useCountUp } from "../utils/useCountUp";

function AnimatedAmount({ value, prefix = "₹", signed = false }) {
  const animated = useCountUp(Math.abs(value));
  const rounded = Math.round(animated);
  const sign = signed ? (value > 0 ? "+" : value < 0 ? "-" : "") : "";
  return (
    <span className="tabular font-mono tracking-tight">
      {sign}{prefix}{rounded.toLocaleString()}
    </span>
  );
}

function StatsCards({ total, income, expenses, count }) {
  const savingsRate = income > 0 ? Math.round(((income - Math.abs(expenses)) / income) * 100) : 0;
  const isSurplus = total >= 0;

  const stats = [
    {
      id: "balance",
      label: "Net Balance",
      value: total,
      signed: true,
      sub: isSurplus ? "Net surplus" : "Net deficit",
      subColor: isSurplus ? "var(--forest)" : "var(--rust)",
      badge: `${count} entries`,
      icon: Wallet,
      iconColor: isSurplus ? "var(--forest)" : "var(--rust)",
      iconBg: isSurplus ? "var(--forest-tint)" : "var(--rust-tint)",
      primaryColor: isSurplus ? "var(--forest)" : "var(--rust)",
    },
    {
      id: "income",
      label: "Total Income",
      value: income,
      signed: false,
      sub: "Inflow this period",
      subColor: "var(--ink-faint)",
      badge: "+ Inflow",
      icon: ArrowDownLeft,
      iconColor: "var(--forest)",
      iconBg: "var(--forest-tint)",
      primaryColor: "var(--forest)",
    },
    {
      id: "expenses",
      label: "Total Expenses",
      value: Math.abs(expenses),
      signed: false,
      sub: "Outflow this period",
      subColor: "var(--ink-faint)",
      badge: "- Outflow",
      icon: ArrowUpRight,
      iconColor: "var(--rust)",
      iconBg: "var(--rust-tint)",
      primaryColor: "var(--rust)",
    },
    {
      id: "savings",
      label: "Savings Rate",
      value: savingsRate,
      isPercentage: true,
      sub: savingsRate > 20 ? "Healthy cash reserve" : savingsRate >= 0 ? "Modest margin" : "Deficit warning",
      subColor: savingsRate > 20 ? "var(--forest)" : savingsRate >= 0 ? "var(--brass-strong)" : "var(--rust)",
      badge: `${Math.max(0, savingsRate)}% target`,
      icon: PiggyBank,
      iconColor: "var(--brass-strong)",
      iconBg: "var(--brass-tint)",
      primaryColor: "var(--brass-strong)",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {stats.map((stat, i) => {
        const Icon = stat.icon;
        return (
          <motion.div
            key={stat.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -3, transition: { duration: 0.18 } }}
            className="surface surface-interactive p-5 relative overflow-hidden"
          >
            {/* Top row: label + icon */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ink-soft)" }}>
                {stat.label}
              </span>
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105"
                style={{ background: stat.iconBg }}
              >
                <Icon size={16} style={{ color: stat.iconColor }} />
              </div>
            </div>

            {/* Middle row: Large formatted number */}
            <div className="text-2xl md:text-[26px] font-display font-semibold mb-2 leading-none" style={{ color: stat.primaryColor }}>
              {stat.isPercentage ? (
                <span className="tabular font-mono tracking-tight">{stat.value}%</span>
              ) : (
                <AnimatedAmount value={stat.value} signed={stat.signed} />
              )}
            </div>

            {/* Bottom row: Subtitle + Badge */}
            <div className="flex items-center justify-between text-xs pt-1" style={{ borderTop: "1px dashed var(--hairline)" }}>
              <span style={{ color: stat.subColor }} className="font-medium">
                {stat.sub}
              </span>
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                style={{ background: "var(--paper-subtle)", color: "var(--ink-soft)" }}
              >
                {stat.badge}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export default StatsCards;
