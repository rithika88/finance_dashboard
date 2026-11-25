import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutGrid, ArrowLeftRight, PieChart, Sun, Moon, LogOut, Wallet, Menu, X, Shield } from "lucide-react";
import { logout } from "../utils/authApi";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutGrid },
  { to: "/transactions", label: "Ledger", icon: ArrowLeftRight },
  { to: "/analytics", label: "Analytics", icon: PieChart },
];

function Sidebar({ user, setUser, darkMode, setDarkMode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Clear client state even if backend cookie clear fails
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setUser(null);
      navigate("/login");
    }
  };

  const isActivePath = (to) => (to === "/" ? location.pathname === "/" : location.pathname.startsWith(to));

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "M";

  const SidebarContent = (
    <>
      {/* Brand Header */}
      <div className="px-5 pb-6 pt-1 flex items-center justify-between border-b" style={{ borderColor: "var(--hairline)" }}>
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm transition-transform hover:scale-105"
            style={{
              background: "linear-gradient(135deg, #1C2722 0%, #111A16 100%)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <Wallet size={19} style={{ color: "#E2B86E" }} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-lg tracking-tight" style={{ color: "var(--ink)" }}>
                Moneta
              </span>
              <span
                className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.2 rounded"
                style={{ background: "var(--brass-tint)", color: "var(--brass-strong)" }}
              >
                PRO
              </span>
            </div>
            <p className="text-[11px] font-medium" style={{ color: "var(--ink-faint)" }}>
              Personal Ledger & AI
            </p>
          </div>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="md:hidden p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: "var(--ink-faint)" }}
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Nav links */}
      <div className="flex-1 px-3 py-5 space-y-1">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--ink-faint)" }}>
          Navigation
        </p>
        <nav className="space-y-1 relative">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActivePath(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setOpen(false)}
                className="relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors"
                style={{
                  color: active ? "var(--ink)" : "var(--ink-soft)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {active && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute inset-0 rounded-xl -z-10"
                    style={{
                      background: "var(--brass-tint)",
                      border: "1px solid var(--brass-glow)",
                    }}
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  />
                )}
                <Icon size={17} style={{ color: active ? "var(--brass-strong)" : "currentColor" }} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Security & Local Vault indicator */}
      <div className="px-4 mb-3">
        <div
          className="p-3 rounded-xl border flex items-center gap-2.5 text-xs"
          style={{ background: "var(--paper-subtle)", borderColor: "var(--hairline)" }}
        >
          <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "var(--forest-tint)" }}>
            <Shield size={13} style={{ color: "var(--forest)" }} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-[11px] truncate" style={{ color: "var(--ink)" }}>
              JWT Encrypted Vault
            </p>
            <p className="text-[10px] truncate" style={{ color: "var(--ink-faint)" }}>
              ML Category Engine Active
            </p>
          </div>
        </div>
      </div>

      {/* Theme Switcher Button */}
      <div className="px-3 mb-2">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5 border"
          style={{ borderColor: "var(--hairline)", color: "var(--ink-soft)" }}
        >
          <span className="flex items-center gap-2.5">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={darkMode ? "sun" : "moon"}
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="inline-flex"
              >
                {darkMode ? <Sun size={16} style={{ color: "var(--brass)" }} /> : <Moon size={16} />}
              </motion.span>
            </AnimatePresence>
            <span>{darkMode ? "Light Mode" : "Dark Mode"}</span>
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded" style={{ background: "var(--paper-subtle)", color: "var(--ink-faint)" }}>
            {darkMode ? "LIGHT" : "DARK"}
          </span>
        </button>
      </div>

      {/* User Profile Footer */}
      <div className="px-3 pt-3 border-t" style={{ borderColor: "var(--hairline)" }}>
        <div className="flex items-center justify-between p-2 rounded-xl mb-1 hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs text-white flex-shrink-0 shadow-xs"
              style={{ background: "linear-gradient(135deg, #9F7324, #141C18)" }}
            >
              {userInitial}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate leading-tight" style={{ color: "var(--ink)" }}>
                {user?.name || "Account"}
              </p>
              <p className="text-[10px] truncate" style={{ color: "var(--ink-faint)" }}>
                {user?.email || "ledger@moneta.app"}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 rounded-lg border hover:bg-red-500/10 hover:border-red-400 transition-colors"
            style={{ borderColor: "var(--hairline)", color: "var(--ink-faint)" }}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div
        className="md:hidden fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-4 z-40 border-b glass-panel"
        style={{ borderColor: "var(--hairline)" }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #1C2722, #111A16)" }}
          >
            <Wallet size={15} style={{ color: "#E2B86E" }} />
          </div>
          <p className="font-display font-semibold text-base" style={{ color: "var(--ink)" }}>
            Moneta
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="p-1.5 rounded-lg border hover:bg-black/5 dark:hover:bg-white/5"
          style={{ borderColor: "var(--hairline)", color: "var(--ink-soft)" }}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Mobile overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="md:hidden fixed inset-0 bg-black/50 z-40 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar container */}
      <aside
        className={`w-64 md:w-60 h-screen fixed flex flex-col py-4 z-50 transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 border-r`}
        style={{
          background: "var(--paper-surface)",
          borderColor: "var(--hairline)",
          boxShadow: "var(--card-shadow)",
        }}
      >
        {SidebarContent}
      </aside>
    </>
  );
}

export default Sidebar;
