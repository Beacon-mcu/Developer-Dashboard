import { useState } from "react";
import { OriginsEditor } from "../../components/OriginsEditor";
import { Button, Card, ErrorNote, Field, PageHeader, SuccessNote, inputClass } from "../../components/ui";
import { api, type AllowedApp } from "../../lib/api";
import { useApp } from "./AppLayout";

const MAX_APPS = 10;
const IOS_BUNDLE = /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const ANDROID_PACKAGE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/;
const TEAM_ID = /^[A-Z0-9]{10}$/;
const CERT_SHA256 = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

// Same rules as the backend (backend/src/lib/apps/origins.ts), so mistakes show before saving.
function checkApp(platform: "ios" | "android", rawId: string, rawTeam: string, rawPrints: string): AllowedApp | { error: string } {
  const id = rawId.trim();
  if (platform === "ios") {
    if (!IOS_BUNDLE.test(id)) return { error: "Enter the bundle ID, for example com.acme.wallet." };
    const team = rawTeam.trim().toUpperCase();
    if (!TEAM_ID.test(team)) return { error: "The Apple team ID is 10 letters or digits (Apple Developer > Membership)." };
    return { platform, id, team_id: team };
  }
  if (!ANDROID_PACKAGE.test(id)) return { error: "Enter the package name, for example com.acme.wallet." };
  const prints = [...new Set(rawPrints.split(/[\s,]+/).filter(Boolean).map((p) => p.toUpperCase()))];
  if (prints.length === 0 || prints.length > 5 || prints.some((p) => !CERT_SHA256.test(p))) {
    return { error: "Add 1 to 5 SHA-256 signing certificate fingerprints (AA:BB:… with 32 pairs), one per line." };
  }
  return { platform, id, sha256: prints };
}

const appLabel = (a: AllowedApp) => `${a.platform === "ios" ? "iOS" : "Android"} · ${a.id}`;
const appDetail = (a: AllowedApp) => (a.platform === "ios" ? `Team ${a.team_id}` : `${a.sha256.length} certificate${a.sha256.length === 1 ? "" : "s"}`);

function MobileAppsEditor({ value, onChange }: { value: AllowedApp[]; onChange: (next: AllowedApp[]) => void }) {
  const [platform, setPlatform] = useState<"ios" | "android">("ios");
  const [id, setId] = useState("");
  const [team, setTeam] = useState("");
  const [prints, setPrints] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const result = checkApp(platform, id, team, prints);
    if ("error" in result) return setError(result.error);
    if (value.some((a) => a.platform === result.platform && a.id === result.id)) return setError("That app is already in the list.");
    if (value.length >= MAX_APPS) return setError(`You can add up to ${MAX_APPS} apps.`);
    onChange([...value, result]);
    setId("");
    setTeam("");
    setPrints("");
    setError(null);
  };

  return (
    <div className="space-y-4">
      {value.length > 0 && (
        <ul className="space-y-2">
          {value.map((a) => (
            <li key={`${a.platform}:${a.id}`} className="flex items-center justify-between gap-3 rounded-xl bg-subtle px-3 py-2">
              <span className="min-w-0 truncate text-sm">
                <span className="font-mono">{appLabel(a)}</span> <span className="text-muted">· {appDetail(a)}</span>
              </span>
              <button
                type="button"
                onClick={() => onChange(value.filter((o) => !(o.platform === a.platform && o.id === a.id)))}
                className="shrink-0 text-sm text-muted hover:text-danger-text"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <Field label="Platform">
          <select className={inputClass} value={platform} onChange={(e) => (setPlatform(e.target.value as "ios" | "android"), setError(null))}>
            <option value="ios">iOS</option>
            <option value="android">Android</option>
          </select>
        </Field>
        <Field label={platform === "ios" ? "Bundle ID" : "Package name"}>
          <input className={inputClass} value={id} onChange={(e) => (setId(e.target.value), setError(null))} placeholder="com.acme.wallet" spellCheck={false} />
        </Field>
      </div>
      {platform === "ios" ? (
        <Field label="Apple team ID" hint="Apple Developer account, Membership details.">
          <input className={inputClass} value={team} onChange={(e) => (setTeam(e.target.value), setError(null))} placeholder="ABCDE12345" spellCheck={false} />
        </Field>
      ) : (
        <Field label="SHA-256 signing certificate fingerprints" hint="One per line. Include your upload key and the Play App Signing key.">
          <textarea
            className={`${inputClass} h-24 font-mono text-xs`}
            value={prints}
            onChange={(e) => (setPrints(e.target.value), setError(null))}
            placeholder="14:6D:E9:83:C5:73:06:50:D8:EE:B9:95:2F:34:FC:64:16:A0:83:42:E6:1D:BE:A8:8A:04:96:B2:3F:CF:44:E5"
            spellCheck={false}
          />
        </Field>
      )}
      <Button type="button" variant="ghost" onClick={add}>
        Add app
      </Button>
      {error && <p className="text-sm text-danger-text">{error}</p>}
    </div>
  );
}

// One save state per card.
function useSaver() {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const run = async (action: () => Promise<void>) => {
    setState("saving");
    setError(null);
    try {
      await action();
      setState("saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      setState("idle");
    }
  };
  return { state, error, run, reset: () => setState("idle") };
}

export function DomainsPage() {
  const { app, setApp } = useApp();
  const savedApps = app.allowed_apps ?? [];
  const [origins, setOrigins] = useState<string[]>(app.allowed_origins);
  const [apps, setApps] = useState<AllowedApp[]>(savedApps);
  const sites = useSaver();
  const mobile = useSaver();

  const sitesDirty = origins.join("\n") !== app.allowed_origins.join("\n");
  const appsDirty = JSON.stringify(apps) !== JSON.stringify(savedApps);

  return (
    <>
      <PageHeader title="Domains" description="The websites and mobile apps allowed to open the Beacon wallet for this app." />
      <div className="max-w-3xl space-y-6">
        <Card
          title="Your sites"
          subtitle={
            <>
              Add your live site's address before you launch, for example <code className="font-mono">https://myapp.com</code>.
              Local development (<code className="font-mono">localhost</code>) works automatically on testnet, with nothing to add. To use mainnet from your own machine, add that exact address (for example http://localhost:3000).
            </>
          }
        >
          <OriginsEditor
            value={origins}
            onChange={(next) => {
              setOrigins(next);
              sites.reset();
            }}
          />
          {sites.error && <ErrorNote>{sites.error}</ErrorNote>}
          {sites.state === "saved" && !sitesDirty && <SuccessNote>Saved.</SuccessNote>}
          <Button onClick={() => sites.run(async () => setApp(await api.updateApp(app.client_id, { allowed_origins: origins })))} disabled={!sitesDirty || sites.state === "saving"}>
            {sites.state === "saving" ? "Saving…" : "Save domains"}
          </Button>
        </Card>

        <Card
          title="Mobile apps"
          subtitle="For React Native apps. Users who already have a wallet on your website get the same wallet in your app. The team ID and certificates let your app use Beacon passkeys."
        >
          <MobileAppsEditor
            value={apps}
            onChange={(next) => {
              setApps(next);
              mobile.reset();
            }}
          />
          {mobile.error && <ErrorNote>{mobile.error}</ErrorNote>}
          {mobile.state === "saved" && !appsDirty && <SuccessNote>Saved.</SuccessNote>}
          <Button onClick={() => mobile.run(async () => setApp(await api.updateApp(app.client_id, { allowed_apps: apps })))} disabled={!appsDirty || mobile.state === "saving"}>
            {mobile.state === "saving" ? "Saving…" : "Save mobile apps"}
          </Button>
        </Card>
      </div>
    </>
  );
}
