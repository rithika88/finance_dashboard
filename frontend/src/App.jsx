import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Analytics from "./pages/Analytics";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import { ToastProvider } from "./components/Toast";
import { getTransactions } from "./utils/api";
import { getMe } from "./utils/authApi";

function PageFade({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function AppRoutes({ user, transactions, setTransactions }) {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageFade>
              <Dashboard transactions={transactions} setTransactions={setTransactions} user={user} />
            </PageFade>
          }
        />
        <Route
          path="/transactions"
          element={
            <PageFade>
              <Transactions transactions={transactions} setTransactions={setTransactions} />
            </PageFade>
          }
        />
        <Route
          path="/analytics"
          element={
            <PageFade>
              <Analytics transactions={transactions} />
            </PageFade>
          }
        />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("darkMode") === "true");

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("darkMode", darkMode);
  }, [darkMode]);

  useEffect(() => {
    // Clean up any legacy localStorage auth state from older builds
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    getMe()
      .then((data) => setUser({ name: data.name, email: data.email }))
      .catch(() => setUser(null))
      .finally(() => setAuthChecking(false));

    const handleAuthExpired = () => {
      setUser(null);
      setTransactions([]);
    };
    window.addEventListener("moneta:auth-expired", handleAuthExpired);
    return () => window.removeEventListener("moneta:auth-expired", handleAuthExpired);
  }, []);

  useEffect(() => {
    if (!user) {
      setTransactions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    getTransactions()
      .then((data) => setTransactions(data))
      .catch((err) => console.error("Failed to load transactions:", err))
      .finally(() => setLoading(false));
  }, [user]);

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-3 text-sm" style={{ background: "var(--paper)", color: "var(--ink-faint)" }}>
        <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
        <span>Verifying session…</span>
      </div>
    );
  }

  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login setUser={setUser} />} />
          <Route path="/signup" element={user ? <Navigate to="/" /> : <Signup setUser={setUser} />} />
          <Route
            path="/*"
            element={
              !user ? (
                <Navigate to="/login" />
              ) : (
                <div className="flex min-h-screen transition-colors" style={{ background: "var(--paper)" }}>
                  <Sidebar user={user} setUser={setUser} darkMode={darkMode} setDarkMode={setDarkMode} />
                  <main className="md:ml-60 flex-1 p-4 pt-18 md:p-8 min-w-0 max-w-7xl mx-auto w-full">
                    {loading ? (
                      <div className="flex items-center justify-center py-20 gap-3 text-sm" style={{ color: "var(--ink-faint)" }}>
                        <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                        <span>Synchronizing your personal ledger…</span>
                      </div>
                    ) : (
                      <AppRoutes user={user} transactions={transactions} setTransactions={setTransactions} />
                    )}
                  </main>
                </div>
              )
            }
          />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
