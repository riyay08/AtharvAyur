import { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Flame,
  Home,
  Leaf,
  Menu,
  MessageSquare,
  User,
  X,
} from "lucide-react";

export const PF_NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "pulse", label: "Daily Pulse", icon: Activity },
  { id: "regimen", label: "My Regimen", icon: Leaf },
  { id: "consult", label: "AI Consult", icon: MessageSquare },
  { id: "analytics", label: "Progress Analytics", icon: BarChart3 },
  { id: "profile", label: "Profile", icon: User },
];

/**
 * @param {{ active: string, onNavigate: (id: string) => void }} props
 */
export function PranaNavBar({ active, onNavigate }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  function navigate(id) {
    onNavigate(id);
    setDrawerOpen(false);
  }

  return (
    <>
      <header className="pf-nav-bar px-4 md:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <Flame className="w-5 h-5 text-[var(--bronze)] flex-shrink-0" />
          <span className="font-display text-2xl tracking-wide text-[var(--ivory)] truncate">Prana Flow</span>
        </div>

        <button
          type="button"
          className="pf-menu-btn p-2.5 rounded-xl liquid-glass hover:bg-white/10 transition-colors flex-shrink-0"
          onClick={() => setDrawerOpen((open) => !open)}
          aria-label={drawerOpen ? "Close menu" : "Open menu"}
          aria-expanded={drawerOpen}
          aria-controls="pf-nav-drawer"
        >
          {drawerOpen ? (
            <X className="w-6 h-6 text-[var(--ivory)]" />
          ) : (
            <Menu className="w-6 h-6 text-[var(--ivory)]" />
          )}
        </button>
      </header>

      <div
        id="pf-nav-drawer"
        className={`pf-drawer-overlay fixed inset-0 transition-opacity duration-300 ${
          drawerOpen ? "opacity-100 pointer-events-auto visible" : "opacity-0 pointer-events-none invisible"
        }`}
        aria-hidden={!drawerOpen}
      >
        <button
          type="button"
          className="absolute inset-0 w-full h-full bg-black/60 backdrop-blur-sm border-0 cursor-pointer"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close menu"
          tabIndex={drawerOpen ? 0 : -1}
        />
        <aside
          className={`pf-drawer-panel liquid-glass absolute right-0 top-0 h-full w-[min(320px,88vw)] rounded-none rounded-l-2xl shadow-2xl ${
            drawerOpen ? "translate-x-0" : "translate-x-full"
          }`}
          onClick={(e) => e.stopPropagation()}
          role="navigation"
          aria-label="Main navigation"
        >
          <div className="pf-drawer-content flex flex-col h-full p-5">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
              <span className="font-display text-xl text-[var(--bronze)]">Navigate</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg hover:bg-white/10"
                aria-label="Close menu"
              >
                <X className="w-5 h-5 text-[var(--ivory)]" />
              </button>
            </div>
            <nav className="flex flex-col gap-1.5 overflow-y-auto pf-scrollbar flex-1">
              {PF_NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`pf-nav-item flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm transition-colors ${
                    active === item.id
                      ? "text-[var(--bronze)] bg-white/10 border border-[var(--bronze)]/30"
                      : "text-[var(--ivory)]/85 hover:bg-white/8 border border-transparent"
                  }`}
                >
                  <item.icon className="w-4 h-4 flex-shrink-0" />
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </aside>
      </div>
    </>
  );
}
