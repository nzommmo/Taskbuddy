import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import QuickAddModal from "../components/QuickAddModal";

const QuickAddContext = createContext({ open: () => {} });
export const useQuickAdd = () => useContext(QuickAddContext);

export function QuickAddProvider({ onSaved, children }) {
  const [state, setState] = useState(null); // null = closed, otherwise { date? }
  const location = useLocation();
  const navigate = useNavigate();

  const open = useCallback((opts = {}) => setState(opts), []);

  // press N anywhere (except while typing in a field)
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== "n") return;
      const el = document.activeElement;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el?.isContentEditable) return;
      e.preventDefault();
      setState((s) => s ?? {});
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // links from reminder emails: /?add=1&date=2026-11-27
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get("add") !== "1") return;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(p.get("date") || "") ? p.get("date") : undefined;
    setState({ date });
    navigate(location.pathname, { replace: true });
  }, [location.search, location.pathname, navigate]);

  const value = useMemo(() => ({ open }), [open]);

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      {state && (
        <QuickAddModal
          initial={state}
          onClose={(didSave) => {
            setState(null);
            if (didSave) onSaved?.();
          }}
        />
      )}
    </QuickAddContext.Provider>
  );
}