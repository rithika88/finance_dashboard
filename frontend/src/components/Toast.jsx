import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { ToastContext } from "../context/ToastContext";

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((toast) => {
            const isError = toast.type === "error";
            const isInfo = toast.type === "info";
            const Icon = isError ? AlertCircle : isInfo ? Info : CheckCircle2;
            const iconColor = isError ? "var(--rust)" : isInfo ? "var(--brass)" : "var(--forest)";

            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.92, transition: { duration: 0.2 } }}
                className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-lg"
                style={{
                  background: "var(--paper-surface)",
                  borderColor: "var(--hairline-strong)",
                  boxShadow: "var(--card-shadow-hover)",
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{
                      background: isError
                        ? "var(--rust-tint)"
                        : isInfo
                        ? "var(--brass-tint)"
                        : "var(--forest-tint)",
                    }}
                  >
                    <Icon size={15} style={{ color: iconColor }} />
                  </div>
                  <p className="text-xs sm:text-sm font-medium truncate" style={{ color: "var(--ink)" }}>
                    {toast.message}
                  </p>
                </div>
                <button
                  onClick={() => removeToast(toast.id)}
                  className="p-1 rounded-md text-sm hover:opacity-75 transition-opacity"
                  style={{ color: "var(--ink-faint)" }}
                  aria-label="Dismiss notification"
                >
                  <X size={14} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export default ToastProvider;