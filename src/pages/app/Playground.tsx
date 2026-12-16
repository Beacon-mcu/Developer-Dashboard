import "../../lib/polyfills"; // must stay first: Stellar needs a global Buffer
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { NETWORKS, type NetworkId } from "@beaconmcu/auth";
import { EventLog } from "../../components/playground/EventLog";
import { explain } from "../../components/playground/explain";
import { usePlayground, WALLET_ADDRESS } from "../../components/playground/usePlayground";
import { Icon } from "../../components/Icon";
import { Button, CodeBlock, Field, inputClass } from "../../components/ui";
import { useAlerts } from "../../components/alerts";
import {
  fetchBalance,
  fundWithFriendbot,
  isStellarAddress,
  trimAmount,
  verifyMessageSignature,
} from "../../lib/stellarTools";
import { appsCache } from "../../lib/cache";
import { useApp } from "./AppLayout";

const AMOUNT = /^\d+(\.\d{1,7})?$/;

// Try the Beacon SDK live, with this app's Client ID: log in, switch network, sign and send. The SDK is built
// exactly the way a developer's own app would build it, and the log shows what it does.
export default function Playground() {
  const { app } = useApp();
  const [silentChoice, setSilent] = useState(false);
  // Signing without the confirmation screen is for testnet only: on a mainnet app it is not offered at all.
  const silentAllowed = app.network === "testnet";
  const silent = silentChoice && silentAllowed;
  const { beacon, address, network, logs, clearLogs, log, call } = usePlayground(app.client_id, app.network, silent);
  const net = NETWORKS[network];

  // The balance follows the address and the network.
  const [balance, setBalance] = useState<string | null | undefined>(undefined);
  const [balanceFailed, setBalanceFailed] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!address) return setBalance(undefined);
    setBalance(undefined);
    setBalanceFailed(false);
    fetchBalance(net.horizonUrl, address)
      .then(setBalance)
      .catch(() => setBalanceFailed(true));
  }, [address, net.horizonUrl, tick]);
  const refresh = () => setTick((t) => t + 1);

  const [tab, setTab] = useState<"send" | "sign">("send");

  return (
    <>
      <div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-ink">Playground</h1>
        {address && (
          <NetworkSwitch network={network} onSwitch={(id) => call(`beacon.switchNetwork("${id}")`, (b) => b.switchNetwork(id))} />
        )}
      </div>

      <div className="space-y-4">
        {address && (
          <WalletBar
            address={address}
            network={network}
            balance={balance}
            balanceFailed={balanceFailed}
            onRefresh={refresh}
            onLogout={() => call("beacon.logout()", (b) => b.logout())}
            onExport={() => call("beacon.exportWallet()", (b) => b.exportWallet())}
            onFund={async () => {
              if (!net.friendbotUrl) return;
              log("call", "Friendbot: fund this account with test XLM");
              await fundWithFriendbot(net.friendbotUrl, address);
              log("ok", "Friendbot funded the account");
              refresh();
            }}
          />
        )}

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {address ? (
            <section className="min-w-0 rounded-xl border border-line bg-surface xl:min-h-[26rem]">
              <div role="tablist" aria-label="Actions" className="flex gap-5 border-b border-line px-4">
                <Tab active={tab === "send"} onClick={() => setTab("send")}>
                  Send XLM
                </Tab>
                <Tab active={tab === "sign"} onClick={() => setTab("sign")}>
                  Sign message
                </Tab>
              </div>
              {/* both stay mounted, so nothing typed is lost when switching tabs */}
              <div className="p-4" hidden={tab !== "send"}>
                <SendPayment network={network} balance={balance} call={call} onSent={refresh} />
                <SkipConfirmation on={silent} allowed={silentAllowed} onChange={setSilent} />
              </div>
              <div className="p-4" hidden={tab !== "sign"}>
                <SignMessage address={address} call={call} />
              </div>
            </section>
          ) : (
            <LogIn ready={!!beacon} appSlug={appsCache.slug(app)} onLogin={() => call("beacon.login()", (b) => b.login())} />
          )}

          <EventLog logs={logs} onClear={clearLogs} />
        </div>
      </div>

      <p className="mt-4 text-xs text-muted">
        Signing in here is a real login, so you will appear under Users.
        {app.network === "mainnet" ? " This app's default network is Mainnet, which uses real XLM." : ""}
      </p>
    </>
  );
}

type Call = ReturnType<typeof usePlayground>["call"];

// ---- small pieces ----

function SmallButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink-soft transition hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 ${className}`}
    />
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`-mb-px h-11 border-b-2 text-sm font-medium transition ${active ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

function Code({ code }: { code: string }) {
  return (
    <details className="group">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <Icon name="chevron" className="-ml-1 h-4 w-4 -rotate-90 transition group-open:rotate-0" />
        Show code
      </summary>
      <div className="mt-2">
        <CodeBlock code={code} />
      </div>
    </details>
  );
}

function NetworkSwitch({ network, onSwitch }: { network: NetworkId; onSwitch: (id: NetworkId) => Promise<unknown> }) {
  const alerts = useAlerts();
  const change = async (id: NetworkId) => {
    try {
      await onSwitch(id);
    } catch (e) {
      const { message, cancelled } = explain(e);
      if (!cancelled) alerts.error(message);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      {network === "mainnet" && <span className="text-xs font-medium text-warn-text">Real XLM</span>}
      <div role="group" aria-label="Network" className="flex rounded-lg border border-line bg-subtle p-0.5">
        {(["testnet", "mainnet"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => change(id)}
            aria-pressed={id === network}
            className={`h-9 rounded-md px-3 text-xs font-medium transition sm:h-7 ${id === network ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
          >
            {id === "testnet" ? "Testnet" : "Mainnet"}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---- log in ----

function LogIn({ ready, appSlug, onLogin }: { ready: boolean; appSlug: string; onLogin: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const alerts = useAlerts();

  const login = async () => {
    setBusy(true);
    try {
      await onLogin();
    } catch (e) {
      const { message, cancelled } = explain(e);
      if (!cancelled)
        alerts.error(
          <>
            {message}
            {/did not load/i.test(message) && (
              <>
                {" "}
                Check that <code className="font-mono">{WALLET_ADDRESS}</code> opens in a new tab. If it does not, set{" "}
                <code className="font-mono">VITE_WALLET_URL</code> and restart. Otherwise check this app's{" "}
                <Link to={`/apps/${appSlug}/domains`} className="font-medium underline">
                  Domains
                </Link>
                .
              </>
            )}
          </>,
        );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-line bg-surface p-4 xl:min-h-[26rem]">
      <div>
        <h2 className="text-sm font-semibold text-ink">Log in to start</h2>
        <p className="mt-1 text-sm text-muted">The Beacon wallet opens. A Stellar wallet is created on the first login.</p>
      </div>
      <Button onClick={login} disabled={!ready || busy}>
        {busy ? "Waiting for the wallet…" : "Log in"}
      </Button>
      <Code code={`const { address } = await beacon.login();`} />
    </section>
  );
}

// ---- the signed-in wallet: balance, address and its buttons ----

function WalletBar(props: {
  address: string;
  network: NetworkId;
  balance: string | null | undefined;
  balanceFailed: boolean;
  onRefresh: () => void;
  onLogout: () => Promise<unknown>;
  onExport: () => Promise<unknown>;
  onFund: () => Promise<void>;
}) {
  const { address, network, balance, balanceFailed } = props;
  const net = NETWORKS[network];
  const alerts = useAlerts();
  const [funding, setFunding] = useState(false);
  const [copied, setCopied] = useState(false);

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (e) {
      const { message, cancelled } = explain(e);
      if (!cancelled) alerts.error(message);
    }
  };
  const fund = async () => {
    setFunding(true);
    await run(props.onFund);
    setFunding(false);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked: the address is still selectable
    }
  };

  return (
    <section className="min-w-0 rounded-xl border border-line bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-xl font-semibold tracking-tight text-ink">
            {balanceFailed ? "Balance unavailable" : balance === null ? "0" : balance === undefined ? "…" : trimAmount(balance)}
            {!balanceFailed && <span className="ml-1.5 text-sm font-medium text-muted">XLM</span>}
          </p>
          <div className="mt-0.5 flex items-center gap-1">
            <code className="min-w-0 break-all font-mono text-xs text-muted">{address}</code>
            <button
              type="button"
              onClick={copy}
              aria-label={copied ? "Address copied" : "Copy address"}
              title={copied ? "Copied" : "Copy address"}
              className="shrink-0 rounded-md p-1.5 text-muted transition hover:bg-subtle hover:text-ink"
            >
              <Icon name={copied ? "check" : "copy"} className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {balance === null && net.friendbotUrl && (
            <SmallButton onClick={fund} disabled={funding}>
              {funding ? "Funding…" : "Get free test XLM"}
            </SmallButton>
          )}
          <SmallButton onClick={props.onRefresh}>Refresh</SmallButton>
          <SmallButton onClick={() => run(props.onExport)}>Back up key</SmallButton>
          <SmallButton onClick={() => run(props.onLogout)}>Log out</SmallButton>
        </div>
      </div>
      {balance === null && (
        <p className="mt-2 text-xs text-muted">
          This account does not exist on {net.name} yet. It opens when it first receives at least 1 XLM.
        </p>
      )}
    </section>
  );
}

// ---- sign a message ----

function SignMessage({ address, call }: { address: string; call: Call }) {
  const [message, setMessage] = useState("Hello from Beacon!");
  const [busy, setBusy] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const alerts = useAlerts();

  const sign = async () => {
    setBusy(true);
    setSignature(null);
    try {
      const { signedMessage, signerAddress } = await call(`beacon.signMessage("${message.slice(0, 30)}")`, (b) =>
        b.signMessage(message),
      );
      setSignature(signedMessage);
      if (signerAddress === address && verifyMessageSignature(address, message, signedMessage)) {
        alerts.success("Valid ✓ The signature was made by this wallet.");
      } else alerts.error("The signature does not match this address.");
    } catch (e) {
      const { message: text, cancelled } = explain(e);
      if (!cancelled) alerts.error(text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Field label="Message">
        <input className={inputClass} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} />
      </Field>
      <Button onClick={sign} disabled={busy || !message}>
        {busy ? "Waiting for approval…" : "Sign message"}
      </Button>
      {signature && (
        <>
          <p className="break-all rounded-lg bg-subtle p-3 font-mono text-xs text-ink-soft">{signature}</p>
        </>
      )}
      <Code code={`const { signedMessage } = await beacon.signMessage(${JSON.stringify(message)});`} />
    </div>
  );
}

// ---- send XLM ----

function SendPayment({
  network,
  balance,
  call,
  onSent,
}: {
  network: NetworkId;
  balance: string | null | undefined;
  call: Call;
  onSent: () => void;
}) {
  const net = NETWORKS[network];
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState(false);
  const alerts = useAlerts();

  const send = async () => {
    const destination = to.trim();
    if (!isStellarAddress(destination)) return alerts.error("Enter a valid Stellar address (it starts with G).");
    if (!AMOUNT.test(amount.trim()) || Number(amount) <= 0) return alerts.error("Enter an amount like 1.5 (at most 7 decimals).");
    if (typeof balance === "string" && Number(amount) + 1 > Number(balance)) {
      return alerts.error("That is more than you can send. An account must keep a 1 XLM reserve.");
    }

    setBusy(true);
    try {
      const payment = { to: destination, amount: amount.trim(), ...(memo.trim() && { memo: memo.trim() }) };
      const result = await call(`beacon.sendPayment(${JSON.stringify(payment)})`, (b) => b.sendPayment(payment));
      alerts.success(
        <>
          Confirmed ✓{" "}
          <a href={`${net.explorerUrl}/tx/${result.hash}`} target="_blank" rel="noreferrer" className="font-mono underline">
            {result.hash.slice(0, 8)}…{result.hash.slice(-8)}
          </a>
        </>,
      );
      onSent();
    } catch (e) {
      const { message, cancelled } = explain(e);
      if (!cancelled) alerts.error(message);
    } finally {
      setBusy(false);
    }
  };

  const codeArgs = `{\n  to: ${JSON.stringify(to || "G...")},\n  amount: ${JSON.stringify(amount || "10")},${memo.trim() ? `\n  memo: ${JSON.stringify(memo.trim())},` : ""}\n}`;

  return (
    <div className="space-y-4">
      <Field label="To">
        <input className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} placeholder="G…" spellCheck={false} />
      </Field>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
        <Field label="Amount (XLM)">
          <input className={inputClass} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1.5" inputMode="decimal" />
        </Field>
        <Field label="Memo (optional)">
          <input className={inputClass} value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={28} placeholder="up to 28 characters" />
        </Field>
      </div>
      <Button onClick={send} disabled={busy || !to || !amount}>
        {busy ? "Waiting for approval…" : "Send"}
      </Button>
      <Code code={`const { hash } = await beacon.sendPayment(${codeArgs});`} />
    </div>
  );
}

function SkipConfirmation({ on, allowed, onChange }: { on: boolean; allowed: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className={`mt-4 flex items-start gap-2.5 border-t border-line pt-3 text-xs ${allowed ? "cursor-pointer" : "opacity-60"}`}>
      <input
        type="checkbox"
        checked={on}
        disabled={!allowed}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 accent-[var(--brand)]"
      />
      <span>
        <span className="font-medium text-ink">Skip the confirmation screen</span>
        <span className="text-muted"> {allowed ? "Testnet XLM payments only." : "Not available for a mainnet app."}</span>
      </span>
    </label>
  );
}
