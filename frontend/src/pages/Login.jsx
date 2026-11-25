import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Wallet, Mail, Lock, Eye, EyeOff, Sparkles, Shield, ArrowRight } from "lucide-react";
import { login } from "../utils/authApi";
import { useToast } from "../context/ToastContext";

function Login({ setUser }) {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(email, password);
      setUser({ name: data.name, email: data.email });
      showToast(`Welcome back, ${data.name}!`, "success");
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid email or password. Please try again.");
    }
    setLoading(false);
  };

  const fillDemoAccount = () => {
    setEmail("ritu@example.com");
    setPassword("password123");
    showToast("Filled demo credentials", "info");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6" style={{ background: "var(--paper)" }}>
      {/* Decorative ambient backdrop */}
      <div
        className="fixed top-1/4 left-1/3 w-96 h-96 rounded-full pointer-events-none opacity-20 blur-3xl"
        style={{ background: "var(--brass)" }}
      />
      <div
        className="fixed bottom-1/4 right-1/3 w-80 h-80 rounded-full pointer-events-none opacity-20 blur-3xl"
        style={{ background: "var(--forest)" }}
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
              Clarity over your cash flow, powered by AI & ML.
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>
              A handcrafted financial ledger built for modern India. Track expenses, auto-classify statements, and uncover deep spending trends with Gemini.
            </p>
          </div>

          {/* Value props pills */}
          <div className="space-y-3">
            {[
              { icon: Sparkles, title: "ML Categorization", desc: "~90% stratified CV accuracy across 11 spending categories" },
              { icon: Shield, title: "Scoped & Private", desc: "User-scoped JWT encryption with MongoDB Atlas storage" },
            ].map((prop, i) => {
              const Icon = prop.icon;
              return (
                <div
                  key={i}
                  className="p-3.5 rounded-2xl border flex items-start gap-3"
                  style={{ background: "var(--paper-surface)", borderColor: "var(--hairline)" }}
                >
                  <div className="w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: "var(--brass-tint)" }}>
                    <Icon size={14} style={{ color: "var(--brass-strong)" }} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold" style={{ color: "var(--ink)" }}>{prop.title}</p>
                    <p className="text-[11px]" style={{ color: "var(--ink-faint)" }}>{prop.desc}</p>
                  </div>
                </div>
              );
            })}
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
              Welcome back
            </h1>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--ink-faint)" }}>
              Sign in to access your ledger and analytics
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
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider block" style={{ color: "var(--ink-soft)" }}>
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--ink-faint)" }} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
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
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="btn-brass w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 mt-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  Authenticating…
                </>
              ) : (
                <>
                  Sign In to Ledger
                  <ArrowRight size={16} />
                </>
              )}
            </motion.button>
          </form>

          {/* Quick Demo Credentials Button */}
          <div className="mt-5 pt-4 border-t text-center" style={{ borderColor: "var(--hairline)" }}>
            <button
              type="button"
              onClick={fillDemoAccount}
              className="text-xs font-medium py-1.5 px-3 rounded-lg border hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              style={{ borderColor: "var(--hairline)", color: "var(--brass-strong)" }}
            >
              Fill Demo Account (Ritu)
            </button>
          </div>

          <p className="text-xs text-center mt-5" style={{ color: "var(--ink-faint)" }}>
            Don't have an account?{" "}
            <Link to="/signup" className="font-semibold underline" style={{ color: "var(--brass-strong)" }}>
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export default Login;
