import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard, ListChecks, FileText, TrendingUp, Building2, Plane, Settings, LogOut, Plus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { QuickAddProvider, useQuickAdd } from "../context/QuickAddContext";
import VerifyBanner from "./VerifyBanner";
import MissingDays from "./MissingDays";

const links = [
  { to: "/", label: "Dashboard", short: "Home", icon: LayoutDashboard, end: true },
  { to: "/tasks", label: "Tasks", short: "Tasks", icon: ListChecks },
  { to: "/review", label: "Review", short: "Review", icon: FileText },
  { to: "/growth", label: "Growth", short: "Growth", icon: TrendingUp },
  { to: "/organizations", label: "Organizations", short: "Orgs", icon: Building2 },
  { to: "/leave", label: "Leave", short: "Leave", icon: Plane },
  { to: "/settings", label: "Settings", short: "Settings", icon: Settings },
];

function Avatar({ user }) {
  return user.avatar ? (
    <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="size-9 rounded-full object-cover" />
  ) : (
    <span className="grid size-9 place-items-center rounded-full bg-sun font-semibold text-ink">
      {user.name?.[0]?.toUpperCase()}
    </span>
  );
}

function Shell({ refresh }) {
  const { user, logout } = useAuth();
  const { open } = useQuickAdd();
  const location = useLocation();

  return (
    <div className="min-h-dvh gap-6 p-4 md:grid md:grid-cols-[230px_1fr] print:block print:p-0">
      <aside className="sticky top-4 hidden h-[calc(100dvh-2rem)] flex-col rounded-3xl bg-ink p-5 text-cream md:flex">
        <h1 className="mb-6 px-2 text-2xl font-semibold tracking-tight">taskbuddy</h1>

        <button
          onClick={() => open()}
          className="mb-6 flex w-full cursor-pointer items-center justify-between rounded-xl bg-cream px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-sand"
        >
          <span className="flex items-center gap-2"><Plus size={16} /> Quick add</span>
          <kbd className="rounded bg-ink/10 px-1.5 py-0.5 text-xs">N</kbd>
        </button>

        <p className="mb-2 px-3 text-xs text-cream/50">General</p>
        <nav className="flex flex-col gap-1">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  isActive ? "bg-cream/15 text-cream" : "text-cream/60 hover:text-cream"
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto flex items-center gap-3 rounded-2xl bg-cream/10 p-3">
          <Avatar user={user} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-cream/50">{user.email}</p>
          </div>
          <button onClick={logout} title="Sign out" className="cursor-pointer text-cream/60 hover:text-cream">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-6xl pb-28 md:pb-4">
        <VerifyBanner />
        {location.pathname === "/" && <MissingDays key={refresh} />}
        {/* the key remounts the page after quick add so its data reloads */}
        <Outlet key={refresh} />
      </main>

      {/* mobile: floating quick-add button + bottom nav */}
      <button
        onClick={() => open()}
        aria-label="Quick add"
        className="no-print fixed bottom-24 right-5 z-40 grid size-14 cursor-pointer place-items-center rounded-full bg-sun text-ink shadow-lg md:hidden"
      >
        <Plus size={26} />
      </button>

      <nav className="no-scrollbar fixed inset-x-4 bottom-4 flex gap-1 overflow-x-auto rounded-full bg-ink p-2 md:hidden">
        {links.map(({ to, short, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex shrink-0 flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] ${
                isActive ? "bg-cream text-ink" : "text-cream/60"
              }`
            }
          >
            <Icon size={18} />
            {short}
          </NavLink>
        ))}
        <button
          onClick={logout}
          className="flex shrink-0 cursor-pointer flex-col items-center gap-0.5 px-3 py-1.5 text-[10px] text-cream/60"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </nav>
    </div>
  );
}

export default function Layout() {
  const [refresh, setRefresh] = useState(0);
  return (
    <QuickAddProvider onSaved={() => setRefresh((n) => n + 1)}>
      <Shell refresh={refresh} />
    </QuickAddProvider>
  );
}