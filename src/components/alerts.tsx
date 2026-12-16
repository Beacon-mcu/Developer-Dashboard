import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

// Every success, error and info message in the dashboard shows here: a toast at the bottom centre that closes by itself.
// Important ones (options.notify) are also kept in the notification bell's list.
export type AlertKind = "success" | "error" | "info";
type Toast = { id: number; kind: AlertKind; message: ReactNode };
export type KeptAlert = { id: number; kind: AlertKind; text: string; at: number };
type Options = { notify?: string };
type Show = (message: ReactNode, options?: Options) => void;
type Alerts = {
  success: Show;
  error: Show;
  info: Show;
  kept: KeptAlert[];
  unread: number;
  markRead: () => void;
  clearKept: () => void;
};

const DURATION: Record<AlertKind, number> = { success: 4000, info: 5000, error: 7000 };
const MAX_SHOWN = 3;
const MAX_KEPT = 20;
const STORAGE_KEY = "beacon.alerts";

// The three tones, from the dashboard's own colours: green, red and the brand colour.
export const ALERT_TONE: Record<AlertKind, string> = {
  success: "border-success-line bg-success-soft text-success-text",
  error: "border-danger-line bg-danger-soft text-danger-text",
  info: "border-line bg-brand-soft text-brand-text",
};

type Stored = { kept: KeptAlert[]; readAt: number };
function readStored(): Stored {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Stored;
  } catch {
    // a broken entry starts a fresh list
  }
  return { kept: [], readAt: 0 };
}

const AlertsContext = createContext<Alerts | null>(null);

export function AlertsProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [stored, setStored] = useState<Stored>(readStored);
  const nextId = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // storage full or blocked: the list still works until the page reloads
    }
  }, [stored]);

  const close = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const stackRef = useRef<HTMLDivElement>(null);

  // A click anywhere outside the toasts closes them.
  const anyOpen = toasts.length > 0;
  useEffect(() => {
    if (!anyOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!stackRef.current?.contains(e.target as Node)) setToasts([]);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [anyOpen]);
  const show = useCallback(
    (kind: AlertKind, message: ReactNode, options?: Options) => {
      const id = nextId.current++;
      setToasts((list) => [...list, { id, kind, message }].slice(-MAX_SHOWN));
      setTimeout(() => close(id), DURATION[kind]);
      if (options?.notify) {
        const at = Date.now();
        setStored((s) => ({ ...s, kept: [{ id: at + id, kind, text: options.notify!, at }, ...s.kept].slice(0, MAX_KEPT) }));
      }
    },
    [close],
  );

  const unread = stored.kept.filter((k) => k.at > stored.readAt).length;
  const api = useMemo<Alerts>(
    () => ({
      success: (m, o) => show("success", m, o),
      error: (m, o) => show("error", m, o),
      info: (m, o) => show("info", m, o),
      kept: stored.kept,
      unread,
      markRead: () => setStored((s) => ({ ...s, readAt: Date.now() })),
      clearKept: () => setStored({ kept: [], readAt: Date.now() }),
    }),
    [show, stored.kept, unread],
  );

  return (
    <AlertsContext.Provider value={api}>
      {children}
      <div ref={stackRef} className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-lg border p-3 text-sm shadow-lg ${ALERT_TONE[t.kind]}`}
          >
            <div className="min-w-0 flex-1">{t.message}</div>
            <button
              type="button"
              onClick={() => close(t.id)}
              aria-label="Close"
              className="-m-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-70 transition hover:opacity-100"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </AlertsContext.Provider>
  );
}

export function useAlerts(): Alerts {
  const alerts = useContext(AlertsContext);
  if (!alerts) throw new Error("useAlerts needs <AlertsProvider>");
  return alerts;
}

// Shows an error kept in state (a failed load) as a toast each time it is set.
export function useErrorAlert(message: string | null) {
  const { error } = useAlerts();
  useEffect(() => {
    if (message) error(message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message]);
}
