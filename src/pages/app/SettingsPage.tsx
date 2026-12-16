import { useId, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAlerts } from "../../components/alerts";
import { Button, inputClass, Modal, PageHeader } from "../../components/ui";
import { api, type App, type Branding, type Network } from "../../lib/api";
import { appsCache } from "../../lib/cache";
import { useApp } from "./AppLayout";

export function SettingsPage() {
  const { app, setApp } = useApp();
  const navigate = useNavigate();

  return (
    <>
      <PageHeader title="Settings" description="Name, network, branding and notifications for this app." />
      <div className="max-w-3xl space-y-6">
        <General app={app} onSaved={setApp} />
        <BrandingSettings app={app} onSaved={setApp} />
        <NotificationSettings app={app} onSaved={setApp} />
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

// One setting: its name and hint on the left, its control on the right (stacked on phones).
function Row({ id, title, hint, children }: { id?: string; title: string; hint: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-3 px-4 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] sm:items-center sm:gap-8 sm:px-6">
      <div className="min-w-0">
        <p id={id} className="text-sm font-medium text-ink">{title}</p>
        <p id={id && `${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function General({ app, onSaved }: { app: App; onSaved: (app: App) => void }) {
  const nameId = useId();
  const networkId = useId();
  const [name, setName] = useState(app.name);
  const [network, setNetwork] = useState<Network>(app.network);
  const [state, setState] = useState<"idle" | "saving">("idle");
  const alerts = useAlerts();

  const dirty = name.trim() !== app.name || network !== app.network;

  const save = async () => {
    setState("saving");
    try {
      onSaved(await api.updateApp(app.client_id, { name: name.trim(), network }));
      alerts.success("Saved.");
    } catch (e) {
      alerts.error(e instanceof Error ? e.message : "Could not save.");
    }
    setState("idle");
  };

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="divide-y divide-line">
        <Row id={nameId} title="App name" hint="Users see this name when they sign in.">
          <input
            className={inputClass}
            aria-labelledby={nameId}
            aria-describedby={`${nameId}-hint`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
          />
        </Row>

        <Row
          id={networkId}
          title="Default network"
          hint={
            <>
              Testnet has free test XLM. Mainnet uses real money. <code className="font-mono text-xs">defaultNetwork</code> in your
              code overrides this.
            </>
          }
        >
          <div role="group" aria-labelledby={networkId} aria-describedby={`${networkId}-hint`} className="grid grid-cols-2 rounded-lg bg-subtle p-1">
            {(["testnet", "mainnet"] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setNetwork(n)}
                aria-pressed={network === n}
                className={`min-h-9 rounded-md text-sm font-medium transition sm:min-h-8 ${
                  network === n ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {n === "testnet" ? "Testnet" : "Mainnet"}
              </button>
            ))}
          </div>
        </Row>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line bg-subtle/50 px-4 py-3 sm:px-6">
        <p role="status" className="text-sm text-muted">
          {dirty ? "You have unsaved changes." : ""}
        </p>
        <Button className="shrink-0" onClick={save} disabled={!dirty || !name.trim() || state === "saving"}>
          {state === "saving" ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </section>
  );
}

const BRANDING_FIELDS: { key: keyof Branding; title: string; hint: string; placeholder: string }[] = [
  { key: "logo_url", title: "Logo URL", hint: "A link to your logo image.", placeholder: "https://example.com/logo.png" },
  { key: "terms_url", title: "Terms and conditions URL", hint: "A link to your terms and conditions.", placeholder: "https://example.com/terms" },
  { key: "privacy_url", title: "Privacy policy URL", hint: "A link to your privacy policy.", placeholder: "https://example.com/privacy" },
];

const brandingOf = (app: App): Branding => ({
  logo_url: app.logo_url ?? "",
  terms_url: app.terms_url ?? "",
  privacy_url: app.privacy_url ?? "",
});

function BrandingSettings({ app, onSaved }: { app: App; onSaved: (app: App) => void }) {
  const baseId = useId();
  const saved = brandingOf(app);
  const [values, setValues] = useState<Branding>(saved);
  const [state, setState] = useState<"idle" | "saving">("idle");
  const alerts = useAlerts();

  const dirty = BRANDING_FIELDS.some(({ key }) => values[key].trim() !== saved[key]);

  const save = async () => {
    setState("saving");
    try {
      const updated = await api.updateBranding(app.client_id, {
        logo_url: values.logo_url.trim(),
        terms_url: values.terms_url.trim(),
        privacy_url: values.privacy_url.trim(),
      });
      onSaved(updated);
      setValues(brandingOf(updated));
      alerts.success("Saved.");
    } catch (e) {
      alerts.error(e instanceof Error ? e.message : "Could not save.");
    }
    setState("idle");
  };

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="border-b border-line px-4 py-4 sm:px-6">
        <h2 className="text-sm font-semibold text-ink">Branding</h2>
        <p className="mt-1 text-sm text-muted">Your logo and legal links. Use full links that start with https://. Leave a box empty to remove it.</p>
      </div>
      <div className="divide-y divide-line">
        {BRANDING_FIELDS.map(({ key, title, hint, placeholder }) => {
          const id = `${baseId}-${key}`;
          return (
            <Row key={key} id={id} title={title} hint={hint}>
              <input
                className={inputClass}
                type="url"
                inputMode="url"
                aria-labelledby={id}
                aria-describedby={`${id}-hint`}
                placeholder={placeholder}
                value={values[key]}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                maxLength={500}
              />
            </Row>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line bg-subtle/50 px-4 py-3 sm:px-6">
        <p role="status" className="text-sm text-muted">
          {dirty ? "You have unsaved changes." : ""}
        </p>
        <Button className="shrink-0" onClick={save} disabled={!dirty || state === "saving"}>
          {state === "saving" ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </section>
  );
}

// Switches save as soon as they are flipped.
function NotificationSettings({ app, onSaved }: { app: App; onSaved: (app: App) => void }) {
  const id = useId();
  const on = app.notify_domain_changes !== false;
  const [busy, setBusy] = useState(false);
  const alerts = useAlerts();

  const toggle = async () => {
    setBusy(true);
    try {
      onSaved(await api.setNotifications(app.client_id, !on));
      const text = `Domain change emails for ${app.name} turned ${on ? "off" : "on"}.`;
      alerts.info(text, { notify: text });
    } catch (e) {
      alerts.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="border-b border-line px-4 py-4 sm:px-6">
        <h2 className="text-sm font-semibold text-ink">Notifications</h2>
        <p className="mt-1 text-sm text-muted">Emails we send to you about this app. Your users' sign-in code emails are always sent.</p>
      </div>
      <Row
        id={id}
        title="Domain changes"
        hint="An email when the sites or mobile apps allowed to open the wallet are added or removed. We recommend keeping this on."
      >
        <div className="sm:text-right">
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-labelledby={id}
            aria-describedby={`${id}-hint`}
            disabled={busy}
            onClick={toggle}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-60 ${
              on ? "bg-brand" : "bg-line-strong"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-surface shadow-sm transition-transform ${on ? "translate-x-5" : "translate-x-0.5"}`}
            />
          </button>
        </div>
      </Row>
    </section>
  );
}

function ArchiveApp({ app, onArchived }: { app: App; onArchived: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const alerts = useAlerts();

  const archive = async () => {
    setBusy(true);
    try {
      await api.archiveApp(app.client_id);
      alerts.success(`${app.name} was archived.`, { notify: `${app.name} was archived.` });
      onArchived();
    } catch (e) {
      alerts.error(e instanceof Error ? e.message : "Could not archive the app.");
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-danger-line bg-surface">
      <Row
        title="Archive app"
        hint="Closes this app to new users. Existing users keep their wallets, and you can restore the app later."
      >
        <div className="sm:text-right">
          <Button variant="danger" onClick={() => setOpen(true)}>
            Archive app
          </Button>
        </div>
      </Row>
      {open && (
        <Modal title={`Archive ${app.name}?`} onClose={() => setOpen(false)}>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-soft">
            <li>New people can no longer sign up.</li>
            <li>Existing users can still sign in and use their wallets, so keep your site online for them.</li>
            <li>The app's settings are locked and it stops counting toward your plan's app limit. Its active users still count.</li>
            <li>You can restore it from the Apps page.</li>
          </ul>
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
    </section>
  );
}
