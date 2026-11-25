import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, RefreshCw, Calendar, TrendingUp, PiggyBank, Copy, Check } from "lucide-react";
import { getAnalyticsInsights } from "../utils/api";
import { useToast } from "../context/ToastContext";

const SECTION_META = {
  "DAILY PATTERN": {
    icon: Calendar,
    label: "Daily Cadence",
    color: "var(--brass-strong)",
    bg: "var(--brass-tint)",
    badge: "Day of Week Pattern",
  },
  "MONTHLY TREND": {
    icon: TrendingUp,
    label: "Trajectory & Trend",
    color: "var(--forest)",
    bg: "var(--forest-tint)",
    badge: "Macro Velocity",
  },
  "REDUCE EXPENSES": {
    icon: PiggyBank,
    label: "Savings Levers",
    color: "var(--rust)",
    bg: "var(--rust-tint)",
    badge: "Efficiency Levers",
  },
};

function parseSections(text) {
  if (!text) return [];
  const lines = text.split("\n").filter((l) => l.trim());
  return lines
    .map((line) => {
      const [key, ...rest] = line.split(":");
      return { key: key.trim().toUpperCase(), text: rest.join(":").trim() };
    })
    .filter((s) => SECTION_META[s.key]);
}

function Skeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-2xl p-5 border space-y-3"
          style={{ background: "var(--paper-subtle)", borderColor: "var(--hairline)" }}
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-xl shimmer" style={{ background: "var(--hairline)" }} />
            <div className="h-4 w-28 rounded shimmer" style={{ background: "var(--hairline)" }} />
          </div>
          <div className="h-3 w-full rounded shimmer" style={{ background: "var(--hairline)" }} />
          <div className="h-3 w-4/5 rounded shimmer" style={{ background: "var(--hairline)" }} />
          <div className="h-3 w-3/5 rounded shimmer" style={{ background: "var(--hairline)" }} />
        </div>
      ))}
    </div>
  );
}

function AnalyticsInsights() {
  const { showToast } = useToast();
  const [insight, setInsight] = useState("");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const fetchInsights = () => {
    setLoading(true);
    getAnalyticsInsights()
      .then((data) => setInsight(data.insight))
      .catch(() => setInsight(""))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const handleCopy = () => {
    if (!insight) return;
    navigator.clipboard.writeText(insight);
    setCopied(true);
    showToast("Analytics insights copied!", "info");
    setTimeout(() => setCopied(false), 2000);
  };

  const sections = parseSections(insight);

  return (
    <div className="surface p-5 sm:p-6 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "var(--brass-tint)" }}>
            <Sparkles size={16} style={{ color: "var(--brass-strong)" }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm sm:text-base leading-none" style={{ color: "var(--ink)" }}>
                Deep Financial Diagnostics
              </h3>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider"
                style={{ background: "var(--brass-tint)", color: "var(--brass-strong)" }}
              >
                AI Synthesized
              </span>
            </div>
            <p className="text-xs mt-0.5" style={{ color: "var(--ink-faint)" }}>
              Algorithmic breakdown of recurring patterns and optimization targets
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopy}
            disabled={loading || !insight}
            className="p-1.5 rounded-lg border text-xs flex items-center gap-1 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            style={{ borderColor: "var(--hairline)", color: "var(--ink-soft)" }}
            title="Copy report"
          >
            {copied ? <Check size={14} style={{ color: "var(--forest)" }} /> : <Copy size={14} />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            onClick={fetchInsights}
            disabled={loading}
            className="p-1.5 rounded-lg border text-xs flex items-center gap-1 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            style={{ borderColor: "var(--hairline)", color: "var(--ink-soft)" }}
            title="Refresh analysis"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div key="skeleton" exit={{ opacity: 0 }}>
            <Skeleton />
          </motion.div>
        ) : sections.length > 0 ? (
          <motion.div
            key="content"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            {sections.map((s, i) => {
              const meta = SECTION_META[s.key];
              const Icon = meta.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="rounded-2xl p-5 border flex flex-col justify-between transition-all hover:shadow-md"
                  style={{
                    background: "var(--paper-subtle)",
                    borderColor: "var(--hairline)",
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: meta.bg }}>
                        <Icon size={16} style={{ color: meta.color }} />
                      </div>
                      <span
                        className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
                        style={{ background: meta.bg, color: meta.color }}
                      >
                        {meta.badge}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--ink)" }}>
                      {meta.label}
                    </h4>
                    <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>
                      {s.text}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <div
            className="p-6 text-center text-xs rounded-xl"
            style={{ background: "var(--paper-subtle)", color: "var(--ink-faint)" }}
          >
            {insight || "No diagnostics generated yet. Add transactions across multiple months for full pattern discovery."}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AnalyticsInsights;
