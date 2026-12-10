import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

// Saved places live only in this browser (localStorage). They are NOT synced to the server.
const KEY = "tripledger_saved_v1";
const SavedContext = createContext(null);
export const useSaved = () => useContext(SavedContext);

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((x) => x && x.type && x.id) : [];
  } catch { return []; }
}

export function SavedProvider({ children }) {
  const [items, setItems] = useState(load);
  const [toast, setToast] = useState("");
  const timer = useRef();

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode: keep in memory only */ }
  }, [items]);

  // Keep several tabs in step.
  useEffect(() => {
    const onStorage = (e) => { if (e.key === KEY) setItems(load()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const say = useCallback((msg) => {
    setToast(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2200);
  }, []);

  const has = useCallback((type, id) => items.some((x) => x.type === type && x.id === id), [items]);

  const toggle = useCallback((type, id, title) => {
    const exists = items.some((x) => x.type === type && x.id === id);
    setItems(exists ? items.filter((x) => !(x.type === type && x.id === id)) : [{ type, id, at: Date.now() }, ...items]);
    say(exists ? `Removed ${title || "item"} from Saved` : `Saved ${title || "item"}`);
  }, [items, say]);

  const clear = useCallback(() => { setItems([]); say("Cleared all saved places"); }, [say]);

  const value = useMemo(() => ({ items, has, toggle, clear, count: items.length }), [items, has, toggle, clear]);

  return (
    <SavedContext.Provider value={value}>
      {children}
      <div className="toast" role="status" aria-live="polite">{toast && <span>{toast}</span>}</div>
    </SavedContext.Provider>
  );
}
