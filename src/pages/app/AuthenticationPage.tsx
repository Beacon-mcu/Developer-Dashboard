import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Icon, type IconName } from "../../components/Icon";
import { ErrorNote, PageHeader } from "../../components/ui";
import { api } from "../../lib/api";
import { useApp } from "./AppLayout";

// The ways people can sign in to this app. At least one of Google, email or passkeys stays on: those give a Beacon wallet.
// External wallets (Freighter, xBull, LOBSTR, ...) can be switched on too: the SDK then shows them next to the others.

function GoogleG() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#25F4EE" d="M15.5 3.5c.6 2.1 1.8 3.4 4 3.6v3.2c-1.5-.1-2.8-.5-4-1.3v5.6a5.4 5.4 0 1 1-4.7-5.3v3.4a2.2 2.2 0 1 0 1.5 2.1V3.5h3.2z" />
      <path fill="#FE2C55" d="M14.2 2.5c.6 2.1 1.8 3.4 4 3.6v2.1c-1.5-.1-2.8-.5-4-1.3v5.6a5.4 5.4 0 1 1-4.7-5.3v2.1a3.3 3.3 0 1 0 2.6 3.2V2.5h2.1z" />
      <path fill="#111827" d="M14.9 3.5c.6 2.1 1.8 3.4 4 3.6v1.1c-1.5-.1-2.8-.5-4-1.3v5.6a5.4 5.4 0 1 1-4.7-5.3v1.1a4.3 4.3 0 1 0 3.6 4.2V3.5h1.1z" />
    </svg>
  );
}

function Switch({ on, locked, busy, label, onChange }: { on: boolean; locked?: boolean; busy?: boolean; label: string; onChange?: (next: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={locked || busy}
      onClick={() => onChange?.(!on)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-brand" : "bg-line-strong"} ${
        locked ? "cursor-not-allowed opacity-60" : busy ? "opacity-60" : "cursor-pointer"
      }`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

// One sign-in method: icon, name, a short hint and its switch. "How it works" opens the longer explanation inside the row.
function Row({
  icon,
  title,
  hint,
  details,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  details: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex items-center gap-3 px-4 py-3.5">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center text-ink-soft">{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-ink">{title}</p>
          <p className="text-xs text-muted">{hint}</p>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={id}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-ink-soft transition hover:text-ink"
          >
            How it works
            <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={2} />
          </button>
        </div>
        {children}
      </div>
      {open && (
        <div id={id} className="relative overflow-hidden border-t border-line px-4 py-3 pl-12 text-xs leading-relaxed text-ink-soft">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-28 opacity-70"
            style={{
              backgroundImage:
                "linear-gradient(to right, transparent, rgba(148, 163, 184, 0.04)), repeating-linear-gradient(135deg, transparent 0 8px, rgba(100, 116, 139, 0.14) 8px 9px)",
              maskImage: "linear-gradient(to right, transparent, black 45%)",
              WebkitMaskImage: "linear-gradient(to right, transparent, black 45%)",
            }}
          />
          <div className="relative z-10">{details}</div>
        </div>
      )}
    </div>
  );
}

const walletIcon: IconName = "wallet";

// TikTok sign-in is off for every app for now. Also change TIKTOK_ENABLED in the wallet (App.tsx).
const TIKTOK_ENABLED: boolean = false;

export function AuthenticationPage() {
  const { app, setApp } = useApp();
  const walletsOn = app.auth_methods.includes("wallets");
  const passkeyOn = app.auth_methods.includes("passkey");
  const emailOn = app.auth_methods.includes("email");
  const googleOn = app.auth_methods.includes("google");
  const tiktokOn = TIKTOK_ENABLED && app.auth_methods.includes("tiktok");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // An app needs at least one way that gives people a Beacon wallet: Google, email or a passkey.
  const beaconOn = [googleOn, tiktokOn, emailOn, passkeyOn].filter(Boolean).length;
  const isLast = (on: boolean) => on && beaconOn === 1;

  const setMethod = async (method: "google" | "tiktok" | "wallets" | "passkey" | "email", on: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const methods = new Set(app.auth_methods);
      if (on) methods.add(method);
      else methods.delete(method);
      setApp(await api.updateApp(app.client_id, { auth_methods: [...methods] }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Authentication" description="How people sign in to this app." />
      <div className="max-w-3xl space-y-3">
        <Row
          icon={<GoogleG />}
          title="Google"
          hint={
            isLast(googleOn)
              ? "Turn on email or passkeys first. An app needs at least one of Google, email or passkeys."
              : "Let people sign in with their Google account."
          }
          details="People who sign in with Google get a Beacon wallet and appear in your Users list and monthly active users with their Google email. Each Google account has its own wallet in this app."
        >
          <Switch
            on={googleOn}
            locked={isLast(googleOn)}
            busy={busy}
            label="Google sign-in"
            onChange={(next) => void setMethod("google", next)}
          />
        </Row>

        <Row
          icon={<TikTokIcon />}
          title="TikTok"
          hint={!TIKTOK_ENABLED ? "Not available right now." : isLast(tiktokOn) ? "Turn on Google, email or passkeys first. An app needs at least one wallet sign-in method." : "Let people sign in with their TikTok account."}
          details="People who sign in with TikTok get a Beacon wallet. TikTok does not provide an email address through basic Login Kit, so their wallet is tied to their TikTok account ID."
        >
          <Switch on={tiktokOn} locked={!TIKTOK_ENABLED || isLast(tiktokOn)} busy={busy} label="TikTok sign-in" onChange={(next) => void setMethod("tiktok", next)} />
        </Row>

        <Row
          icon={<Icon name={walletIcon} className="h-5 w-5" />}
          title="External wallets"
          hint="Let people connect Freighter, xBull, LOBSTR, Hana, Albedo or Rabet. Shown next to Google when they sign in."
          details={
            <>
              People who connect an external wallet keep their own keys. <code className="font-mono">sendPayment</code> and{" "}
              <code className="font-mono">signTransaction</code> still work: their wallet asks them to approve each one. They are
              not added to your Users list or your monthly active users.
            </>
          }
        >
          <Switch on={walletsOn} busy={busy} label="External wallets" onChange={(next) => void setMethod("wallets", next)} />
        </Row>

        <Row
          icon={<Icon name="mail" className="h-5 w-5" />}
          title="Email"
          hint="Let people sign in with a 6-digit code sent to their email. Shown at the top of the sign-in window."
          details="People who sign in with email get a Beacon wallet, the same as with Google, and appear in your Users list and monthly active users with their email address. Each email has its own wallet."
        >
          <Switch on={emailOn} locked={isLast(emailOn)} busy={busy} label="Email" onChange={(next) => void setMethod("email", next)} />
        </Row>

        <Row
          icon={<Icon name="passkey" className="h-5 w-5" />}
          title="Passkeys"
          hint="Let people sign in with their fingerprint, face or screen lock. Shown next to Google when they sign in."
          details="People who use a passkey get a Beacon wallet, the same as with Google, and appear in your Users list and monthly active users. They have no email. A passkey is kept by their device or password manager."
        >
          <Switch on={passkeyOn} locked={isLast(passkeyOn)} busy={busy} label="Passkeys" onChange={(next) => void setMethod("passkey", next)} />
        </Row>

        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </>
  );
}
