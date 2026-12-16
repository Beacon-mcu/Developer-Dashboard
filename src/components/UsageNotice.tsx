import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { api, type Billing } from "../lib/api";
import { WarnNote } from "./ui";
import { ALERT_TONE, useAlerts } from "./alerts";

const timeAgo = (at: number) => {
  const minutes = Math.round((Date.now() - at) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} h ago` : new Date(at).toLocaleDateString();
};

export function UsageNotice({ compact = false }: { compact?: boolean }) {
  const [billing, setBilling] = useState<Billing | null>(null);
  const [open, setOpen] = useState(false);
  const { kept, unread, markRead, clearKept } = useAlerts();
  const panelRef = useRef<HTMLDivElement>(null);

  // The dropdown closes on a click anywhere outside it, and on Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    api
      .billing()
      .then(setBilling)
      .catch(() => undefined); // the page works without it
  }, []);

  let message: string | null = null;
  if (billing?.limits) {
    const name = billing.plans.find((p) => p.id === billing.plan)?.name ?? billing.plan;
    const { monthlyActiveUsers: users, apps } = billing.usage;
    const userLimit = billing.limits.monthlyActiveUsers;
    const appLimit = billing.limits.apps;
    if (userLimit !== null && users >= userLimit) {
      message = `Your apps have reached the ${userLimit.toLocaleString()} monthly active users in your ${name} plan.`;
    } else if (userLimit !== null && users >= userLimit * 0.8) {
      message = `Your apps are using ${users.toLocaleString()} of the ${userLimit.toLocaleString()} monthly active users in your ${name} plan.`;
    } else if (appLimit !== null && apps >= appLimit) {
      message = `You are using all ${appLimit} apps in your ${name} plan.`;
    }
  }

  if (compact) {
    return (
      <div ref={panelRef} className="relative">
        <button
          type="button"
          aria-label={message || unread ? "Open notifications" : "Notifications"}
          aria-expanded={open}
          onClick={() => {
            if (!open) markRead();
            setOpen(!open);
          }}
          className="relative flex h-full w-9 items-center justify-center text-muted transition hover:bg-subtle hover:text-ink sm:w-11"
        >
          <Bell className="size-[18px]" strokeWidth={1.75} />
          {(message || unread > 0) && <span className="absolute right-2 top-2.5 size-1.5 sm:right-3 rounded-full bg-danger" />}
        </button>
        {open && (
          <div className="absolute right-0 top-11 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-3 shadow-lg">
            {message && (
              <WarnNote>
                {message}{" "}
                <Link to="/pricing" className="font-medium underline">
                  See plans
                </Link>
              </WarnNote>
            )}
            {kept.length > 0 && (
              <>
                <ul className={`max-h-80 space-y-2 overflow-y-auto ${message ? "mt-3" : ""}`}>
                  {kept.map((k) => (
                    <li key={k.id} className={`rounded-lg border p-2.5 text-sm ${ALERT_TONE[k.kind]}`}>
                      <p>{k.text}</p>
                      <p className="mt-0.5 text-xs opacity-75">{timeAgo(k.at)}</p>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex justify-end">
                  <button type="button" onClick={clearKept} className="rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:bg-subtle hover:text-ink">
                    Clear all
                  </button>
                </div>
              </>
            )}
            {!message && kept.length === 0 && <p className="px-1 py-2 text-sm text-muted">No new notifications.</p>}
          </div>
        )}
      </div>
    );
  }

  if (!message) return null;

  return (
    <div className="mb-6">
      <WarnNote>
        {message}{" "}
        <Link to="/pricing" className="font-medium underline">
          See plans
        </Link>
      </WarnNote>
    </div>
  );
}
