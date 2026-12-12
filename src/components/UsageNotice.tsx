import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { api, type Billing } from "../lib/api";
import { WarnNote } from "./ui";

export function UsageNotice({ compact = false }: { compact?: boolean }) {
  const [billing, setBilling] = useState<Billing | null>(null);
  const [open, setOpen] = useState(false);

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
      <div className="relative">
        <button
          type="button"
          aria-label={message ? "Open notifications" : "Notifications"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="relative flex h-full w-9 items-center justify-center text-muted transition hover:bg-subtle hover:text-ink sm:w-11"
        >
          <Bell className="size-[18px]" strokeWidth={1.75} />
          {message && <span className="absolute right-2 top-2.5 size-1.5 sm:right-3 rounded-full bg-danger" />}
        </button>
        {open && (
          <div className="absolute right-0 top-11 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-3 shadow-lg">
            {message ? (
              <WarnNote>
                {message}{" "}
                <Link to="/pricing" className="font-medium underline">
                  See plans
                </Link>
              </WarnNote>
            ) : (
              <p className="px-1 py-2 text-sm text-muted">No new notifications.</p>
            )}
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
