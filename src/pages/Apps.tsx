import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CreateAppDialog } from "../components/CreateAppDialog";
import { Icon } from "../components/Icon";
import { Button, PageHeader, Skeleton } from "../components/ui";
import { useAlerts, useErrorAlert } from "../components/alerts";
import { api, type App } from "../lib/api";
import { appsCache } from "../lib/cache";
import { formatDate } from "../lib/format";

export function Apps() {
  const [apps, setApps] = useState<App[] | null>(appsCache.get());
  const [archived, setArchived] = useState<App[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  useErrorAlert(error);

  useEffect(() => {
    api
      .listAllApps()
      .then((list) => {
        appsCache.set(list.apps);
        setApps(list.apps);
        setArchived(list.archived ?? []);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load your apps."));
  }, []);

  const restored = (app: App) => {
    appsCache.upsert(app);
    setApps(appsCache.get());
    setArchived((list) => list.filter((a) => a.client_id !== app.client_id));
  };

  return (
    <>
      <PageHeader
        title="Apps"
        description="Each app has its own Client ID, domains and users."
        actions={
          <Button onClick={() => setCreating(true)} className="w-full sm:w-auto">
            <Icon name="plus" />
            Create app
          </Button>
        }
      />


      {!apps && !error && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-56 w-full rounded-2xl" />)}
        </div>
      )}

      {apps && apps.length === 0 && (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center sm:p-12">
          <h2 className="text-lg font-semibold text-ink">{archived.length > 0 ? "No active apps" : "Create your first app"}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            An app is how your project connects to Beacon. It gives you a Client ID to put in your code, so your users can
            sign in with Google and get a Stellar wallet.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Button onClick={() => setCreating(true)}>
              <Icon name="plus" />
              Create app
            </Button>
            <Link
              to="/docs"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line-strong px-4 py-2 text-sm font-medium text-ink-soft hover:bg-subtle sm:min-h-10"
            >
              Read the docs
            </Link>
          </div>
        </div>
      )}

      {apps && apps.length > 0 && (
        <ul className="grid max-w-3xl gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {apps.map((app) => (
            <li
              key={app.client_id}
              className="flex min-h-32 flex-col border border-line bg-surface p-4 shadow-sm"
            >
              <Link to={`/apps/${appsCache.slug(app)}`} className="block min-w-0 font-medium text-ink hover:text-brand-text">
                <span className="block truncate">{app.name}</span>
              </Link>
              <p className="mt-auto text-xs text-muted">Created {formatDate(app.created_at)}</p>
            </li>
          ))}
        </ul>
      )}

      {archived.length > 0 && <ArchivedApps apps={archived} onRestored={restored} />}

      {creating && <CreateAppDialog onClose={() => setCreating(false)} />}
    </>
  );
}

function ArchivedApps({ apps, onRestored }: { apps: App[]; onRestored: (app: App) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const alerts = useAlerts();

  const restore = async (clientId: string) => {
    setBusy(clientId);
    try {
      const app = await api.restoreApp(clientId);
      onRestored(app);
      alerts.success(`${app.name} was restored.`, { notify: `${app.name} was restored.` });
    } catch (e) {
      alerts.error(e instanceof Error ? e.message : "Could not restore the app.");
    }
    setBusy(null);
  };

  return (
    <section className="mt-10 max-w-3xl">
      <h2 className="text-base font-semibold text-ink">Archived</h2>
      <p className="mt-1 text-sm text-muted">Closed to new users. Existing users can still sign in and use their wallets.</p>
      <ul className="mt-4 divide-y divide-line border border-line bg-surface">
        {apps.map((app) => (
          <li key={app.client_id} className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{app.name}</p>
              {app.archived_at && <p className="mt-0.5 text-xs text-muted">Archived {formatDate(app.archived_at)}</p>}
            </div>
            <Button variant="ghost" className="shrink-0" onClick={() => restore(app.client_id)} disabled={busy !== null}>
              {busy === app.client_id ? "Restoring…" : "Restore"}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
