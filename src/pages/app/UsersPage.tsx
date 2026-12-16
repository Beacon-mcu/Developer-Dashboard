import { useState } from "react";
import { PageHeader } from "../../components/ui";
import { UserGrowth } from "../../components/UserGrowth";
import { UsersTable } from "../../components/UsersTable";
import { useApp } from "./AppLayout";

type Tab = "list" | "growth";

export function UsersPage() {
  const { app } = useApp();
  const [tab, setTab] = useState<Tab>("list");
  return (
    <>
      <PageHeader title="Users" description="Everyone who has signed in to this app, and the wallet they got." />
      <div role="tablist" aria-label="Users view" className="mb-4 flex w-fit rounded-lg border border-line bg-subtle p-0.5">
        {(["list", "growth"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`h-8 rounded-md px-4 text-sm font-medium transition ${tab === t ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
          >
            {t === "list" ? "List" : "Growth"}
          </button>
        ))}
      </div>
      {tab === "list" ? <UsersTable clientId={app.client_id} network={app.network} /> : <UserGrowth clientId={app.client_id} />}
    </>
  );
}
