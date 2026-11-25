import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Wallet, User, Mail, Lock, Eye, EyeOff, ArrowRight, Check } from "lucide-react";
import { signup } from "../utils/authApi";
import { useToast } from "../context/ToastContext";

function Signup({ setUser }) {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    try {
      const data = await signup(name, email, password);
      setUser({ name: data.name, email: data.email });
      showToast(`Welcome to Moneta, ${data.name}!`, "success");
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.detail || "Signup failed. This email may already be registered.");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6" style={{ background: "var(--paper)" }}>
      {/* Decorative ambient backdrop */}
      <div
        className="fixed top-1/4 right-1/3 w-96 h-96 rounded-full pointer-events-none opacity-20 blur-3xl"
        style={{ background: "var(--forest)" }}
      />
      <div
        className="fixed bottom-1/4 left-1/3 w-80 h-80 rounded-full pointer-events-none opacity-20 blur-3xl"
        style={{ background: "var(--brass)" }}
      />

      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center z-10">
        {/* Left Feature Showcase (Desktop) */}
        <div className="hidden md:flex md:col-span-6 flex-col justify-between p-8 space-y-6">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-md"
                style={{ background: "linear-gradient(135deg, #1C2722, #111A16)" }}
              >
                <Wallet size={22} style={{ color: "#E2B86E" }} />
              </div>
              <div>
                <span className="font-display font-bold text-2xl tracking-tight" style={{ color: "var(--ink)" }}>
                  Moneta
                </span>
                <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                  Personal Financial Ledger
                </p>
              </div>
            </div>

            <h2 className="text-3xl font-display font-semibold leading-tight mb-3" style={{ color: "var(--ink)" }}>
              Take full ownership of your personal wealth.
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>
              No spreadsheets, no confusion. Auto-categorize transactions with machine learning and get executive-level AI insights in seconds.
            </p>
          </div>

          <div className="space-y-3">
            {[
              "ML transaction classifier across 11 spending categories",
              "Instant CSV statement import for all major banks",
              "Interactive monthly cash flow, day-of-week cadence & category breakdowns",
              "Gemini 2.5 Flash financial guidance & spending diagnostics",
            ].map((text, i) => (
              <div key={i} className="flex items-center gap-2.5 text-xs" style={{ color: "var(--ink-soft)" }}>
                <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "var(--forest-tint)", color: "var(--forest)" }}>
                  <Check size={11} />
                </div>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="md:col-span-6 surface p-6 sm:p-8 w-full max-w-md mx-auto"
        >
          <div className="md:hidden flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #1C2722, #111A16)" }}>
              <Wallet size={18} style={{ color: "#E2B86E" }} />
            </div>
            <p className="font-display font-semibold text-xl" style={{ color: "var(--ink)" }}>Moneta</p>
          </div>

          <div className="mb-6">
            <h1 className="text-xl sm:text-2xl font-display font-semibold" style={{ color: "var(--ink)" }}>
              Create your account
            </h1>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--ink-faint)" }}>
              Join Moneta and begin tracking your finances
            </p>
          </div>

          {/* Error Message */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, height: "auto", marginBottom: 16 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                className="text-xs sm:text-sm p-3 rounded-xl border flex items-center gap-2"
                style={{ background: "var(--rust-tint)", borderColor: "var(--rust)", color: "var(--rust)" }}
              >
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider block mb-1.5" style={{ color: "var(--ink-soft)" }}>
                Full Name
              </label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--ink-faint)" }} />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ritu Sharma"
                  required
                  className="field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider block mb-1.5" style={{ color: "var(--ink-soft)" }}>
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--ink-faint)" }} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  required
                  className="field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider block mb-1.5" style={{ color: "var(--ink-soft)" }}>
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--ink-faint)" }} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  required
                  minLength={8}
                  className="field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1"
                  style={{ color: "var(--ink-faint)" }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-[11px] mt-1" style={{ color: "var(--ink-faint)" }}>
                Must be at least 8 characters
              </p>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="btn-brass w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 mt-3"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  Creating Ledger Account…
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={16} />
                </>
              )}
            </motion.button>
          </form>

          <p className="text-xs text-center mt-6" style={{ color: "var(--ink-faint)" }}>
            Already have an account?{" "}
            <Link to="/login" className="font-semibold underline" style={{ color: "var(--brass-strong)" }}>
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export default Signup;
