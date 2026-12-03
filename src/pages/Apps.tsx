import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CreateAppDialog } from "../components/CreateAppDialog";
import { Icon } from "../components/Icon";
import { Button, ErrorNote, PageHeader, Skeleton } from "../components/ui";
import { api, type App } from "../lib/api";
import { appsCache } from "../lib/cache";
import { formatDate } from "../lib/format";

export function Apps() {
  const [apps, setApps] = useState<App[] | null>(appsCache.get());
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api
      .listApps()
      .then((list) => {
        appsCache.set(list);
        setApps(list);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load your apps."));
  }, []);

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

      {error && <ErrorNote>{error}</ErrorNote>}

      {!apps && !error && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-56 w-full rounded-2xl" />)}
        </div>
      )}

      {apps && apps.length === 0 && (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center sm:p-12">
          <h2 className="text-lg font-semibold text-ink">Create your first app</h2>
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

      {creating && <CreateAppDialog onClose={() => setCreating(false)} />}
    </>
  );
}
