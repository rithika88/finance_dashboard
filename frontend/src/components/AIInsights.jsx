import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, RefreshCw, Copy, Check, Lightbulb, TrendingUp, AlertTriangle } from "lucide-react";
import { getInsights } from "../utils/api";
import { useToast } from "../context/ToastContext";

function Skeleton() {
  return (
    <div className="space-y-3 py-1">
      {[100, 85, 70].map((width, i) => (
        <div key={i} className="flex items-start gap-3">
          <div className="w-5 h-5 rounded-full shimmer flex-shrink-0 mt-0.5" style={{ background: "var(--hairline)" }} />
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 rounded-md shimmer" style={{ background: "var(--hairline)", width: `${width}%` }} />
            <div className="h-2.5 rounded-md shimmer" style={{ background: "var(--hairline)", width: `${width - 25}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function parsePointTag(point) {
  const lower = point.toLowerCase();
  if (lower.includes("alert") || lower.includes("warning") || lower.includes("overspend") || lower.includes("high")) {
    return { tag: "Alert", icon: AlertTriangle, color: "var(--rust)", bg: "var(--rust-tint)" };
  }
  if (lower.includes("save") || lower.includes("reduce") || lower.includes("cut") || lower.includes("tip")) {
    return { tag: "Opportunity", icon: Lightbulb, color: "var(--brass-strong)", bg: "var(--brass-tint)" };
  }
  return { tag: "Pattern", icon: TrendingUp, color: "var(--forest)", bg: "var(--forest-tint)" };
}

function AIInsights() {
  const { showToast } = useToast();
  const [insight, setInsight] = useState("");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const fetchInsights = () => {
    setLoading(true);
    getInsights()
      .then((data) => setInsight(data.insight))
      .catch(() => setInsight("Unable to generate live insights. Add more transactions to trigger Gemini financial analysis."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const handleCopy = () => {
    if (!insight) return;
    navigator.clipboard.writeText(insight);
    setCopied(true);
    showToast("Insights copied to clipboard!", "info");
    setTimeout(() => setCopied(false), 2000);
  };

  const points = insight
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("-") || l.startsWith("•") || (l.length > 5 && !l.includes("Here are")));

  return (
    <div className="surface p-5 sm:p-6 mb-6 relative overflow-hidden">
      {/* Decorative subtle ambient brass glow behind */}
      <div
        className="absolute -top-12 -right-12 w-48 h-48 rounded-full pointer-events-none opacity-40 blur-3xl"
        style={{ background: "var(--brass)" }}
      />

      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "var(--brass-tint)" }}
          >
            <Sparkles size={16} style={{ color: "var(--brass-strong)" }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm sm:text-base leading-none" style={{ color: "var(--ink)" }}>
                AI Financial Copilot
              </h3>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider"
                style={{ background: "var(--brass-tint)", color: "var(--brass-strong)" }}
              >
                Gemini 2.5
              </span>
            </div>
            <p className="text-xs mt-0.5" style={{ color: "var(--ink-faint)" }}>
              Pattern analysis & tailored suggestions based on your ledger
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={handleCopy}
            disabled={loading || !insight}
            className="p-1.5 rounded-lg border text-xs flex items-center gap-1 transition-colors"
            style={{
              borderColor: "var(--hairline)",
              color: "var(--ink-soft)",
              background: "var(--paper-surface)",
            }}
            title="Copy insights"
          >
            {copied ? <Check size={14} style={{ color: "var(--forest)" }} /> : <Copy size={14} />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={fetchInsights}
            disabled={loading}
            className="p-1.5 rounded-lg border text-xs flex items-center gap-1 transition-colors"
            style={{
              borderColor: "var(--hairline)",
              color: "var(--ink-soft)",
              background: "var(--paper-surface)",
            }}
            title="Refresh analysis"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </motion.button>
        </div>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div key="skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Skeleton />
          </motion.div>
        ) : (
          <motion.div key="content" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-2.5">
            {points.length > 0 ? (
              points.map((rawPoint, i) => {
                const cleaned = rawPoint.replace(/^[-•*]\s*/, "");
                const meta = parsePointTag(cleaned);
                const Icon = meta.icon;

                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.07, duration: 0.25 }}
                    className="p-3 rounded-xl border flex items-start gap-3 transition-colors"
                    style={{
                      background: "var(--paper-subtle)",
                      borderColor: "var(--hairline)",
                    }}
                  >
                    <div
                      className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: meta.bg }}
                    >
                      <Icon size={13} style={{ color: meta.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.2 rounded"
                          style={{ background: meta.bg, color: meta.color }}
                        >
                          {meta.tag}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink)" }}>
                        {cleaned}
                      </p>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <p className="text-sm py-2" style={{ color: "var(--ink-soft)" }}>
                {insight}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AIInsights;
