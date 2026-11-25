import { motion } from "framer-motion";
import { Calendar, CalendarRange, Clock, Sparkles } from "lucide-react";
import { PERIODS } from "../utils/dateFilters";

const ICONS = {
  week: Clock,
  month: Calendar,
  year: CalendarRange,
  all: Sparkles,
};

function PeriodFilter({ period, setPeriod }) {
  return (
    <div
      className="inline-flex p-1 rounded-xl border overflow-x-auto max-w-full"
      style={{
        background: "var(--paper-subtle)",
        borderColor: "var(--hairline)",
      }}
    >
      {PERIODS.map((p) => {
        const active = period === p.id;
        const Icon = ICONS[p.id] || Calendar;

        return (
          <button
            key={p.id}
            onClick={() => setPeriod(p.id)}
            className="relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors z-10"
            style={{
              color: active ? "var(--ink)" : "var(--ink-soft)",
              fontWeight: active ? 600 : 500,
            }}
          >
            {active && (
              <motion.div
                layoutId="period-active-pill"
                className="absolute inset-0 rounded-lg -z-10"
                style={{
                  background: "var(--paper-surface)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)",
                  border: "1px solid var(--hairline)",
                }}
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
              />
            )}
            <Icon size={14} className={active ? "opacity-100" : "opacity-60"} />
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

export default PeriodFilter;
