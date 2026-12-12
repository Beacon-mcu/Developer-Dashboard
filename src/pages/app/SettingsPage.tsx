import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, ErrorNote, Field, inputClass, Modal, PageHeader, SuccessNote } from "../../components/ui";
import { api, type App, type Network } from "../../lib/api";
import { appsCache } from "../../lib/cache";
import { useApp } from "./AppLayout";

export function SettingsPage() {
  const { app, setApp } = useApp();
  const navigate = useNavigate();

  return (
    <>
      <PageHeader title="Settings" description="Name and network for this app." />
      <div className="max-w-3xl space-y-6">
        <General app={app} onSaved={setApp} />
        <ArchiveApp
          app={app}
          onArchived={() => {
            appsCache.remove(app.client_id);
            navigate("/apps", { replace: true });
          }}
        />
      </div>
    </>
  );
}

function General({ app, onSaved }: { app: App; onSaved: (app: App) => void }) {
  const [name, setName] = useState(app.name);
  const [network, setNetwork] = useState<Network>(app.network);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  const dirty = name.trim() !== app.name || network !== app.network;

  const save = async () => {
    setState("saving");
    setError(null);
    try {
      onSaved(await api.updateApp(app.client_id, { name: name.trim(), network }));
      setState("saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      setState("idle");
    }
  };

  return (
    <Card title="General">
      <Field label="App name" hint="Users see this name when they sign in.">
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </Field>

      <Field
        label="Default network"
        hint="Testnet has free test XLM. Mainnet uses real money. Your code can also choose with defaultNetwork."
      >
        <div className="flex gap-2">
          {(["testnet", "mainnet"] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setNetwork(n)}
              aria-pressed={network === n}
              className={`min-h-10 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                network === n
                  ? "border-brand bg-brand-soft text-brand-text"
                  : "border-line-strong bg-surface text-ink-soft hover:bg-subtle"
              }`}
            >
              {n === "testnet" ? "Testnet" : "Mainnet"}
            </button>
          ))}
        </div>
      </Field>

      {error && <ErrorNote>{error}</ErrorNote>}
      {state === "saved" && !dirty && <SuccessNote>Saved.</SuccessNote>}
      <Button onClick={save} disabled={!dirty || !name.trim() || state === "saving"}>
        {state === "saving" ? "Saving…" : "Save changes"}
      </Button>
    </Card>
  );
}

function ArchiveApp({ app, onArchived }: { app: App; onArchived: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const archive = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.archiveApp(app.client_id);
      onArchived();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not archive the app.");
      setBusy(false);
    }
  };

  return (
    <Card
      title="Archive app"
      tone="danger"
      subtitle="Closes this app to new users and moves it to your archived apps. Existing users keep their wallets, and you can restore the app later."
    >
      <Button variant="danger" onClick={() => setOpen(true)}>
        Archive app
      </Button>
      {open && (
        <Modal title={`Archive ${app.name}?`} onClose={() => setOpen(false)}>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-soft">
            <li>New people can no longer sign up.</li>
            <li>Existing users can still sign in and use their wallets, so keep your site online for them.</li>
            <li>The app's settings are locked and it stops counting toward your plan's app limit. Its active users still count.</li>
            <li>You can restore it from the Apps page.</li>
          </ul>
          {error && (
            <div className="mt-3">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={archive} disabled={busy}>
              {busy ? "Archiving…" : "Archive app"}
            </Button>
          </div>
        </Modal>
      )}
    </Card>
  );
}
