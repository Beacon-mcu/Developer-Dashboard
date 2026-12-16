import { useEffect, useState } from "react";
import { NETWORKS, type NetworkId } from "@beaconmcu/auth";
import { formatDate, shortAddress } from "../lib/format";
import { Skeleton } from "./ui";
import { useErrorAlert } from "./alerts";

const LIMIT = 10;

type Op = {
  id: string;
  type: string;
  created_at: string;
  transaction_hash: string;
  from?: string;
  to?: string;
  funder?: string;
  account?: string;
  into?: string;
  amount?: string;
  starting_balance?: string;
  asset_type?: string;
  asset_code?: string;
  limit?: string;
  asset_balance_changes?: { asset_type: string; asset_code?: string; from?: string; to?: string; amount: string }[];
};

type Row = { id: string; date: string; hash: string; text: string; amount?: string; dir?: "in" | "out" };

const trim = (n: string) => (n.includes(".") ? n.replace(/0+$/, "").replace(/\.$/, "") : n);
const asset = (type?: string, code?: string) => (type === "native" ? "XLM" : (code ?? "token"));

// One operation, told from this user's side.
function describe(op: Op, me: string): Omit<Row, "id" | "date" | "hash"> {
  switch (op.type) {
    case "create_account":
      return op.funder === me
        ? { text: `Activated ${shortAddress(op.account ?? "")}`, amount: `${trim(op.starting_balance ?? "0")} XLM`, dir: "out" }
        : { text: `Account activated by ${shortAddress(op.funder ?? "")}`, amount: `${trim(op.starting_balance ?? "0")} XLM`, dir: "in" };
    case "payment":
    case "path_payment_strict_send":
    case "path_payment_strict_receive": {
      const amount = `${trim(op.amount ?? "0")} ${asset(op.asset_type, op.asset_code)}`;
      return op.from === me
        ? { text: `Sent to ${shortAddress(op.to ?? "")}`, amount, dir: "out" }
        : { text: `Received from ${shortAddress(op.from ?? "")}`, amount, dir: "in" };
    }
    case "account_merge":
      return { text: `Account merged into ${shortAddress(op.into ?? "")}`, dir: "out" };
    case "change_trust":
      return { text: op.limit === "0.0000000" ? `Removed ${op.asset_code ?? "asset"}` : `Added ${op.asset_code ?? "asset"}` };
    case "invoke_host_function": {
      const mine = op.asset_balance_changes?.find((c) => c.from === me || c.to === me);
      if (!mine) return { text: "Smart contract call" };
      const out = mine.from === me;
      return { text: "Smart contract call", amount: `${trim(mine.amount)} ${asset(mine.asset_type, mine.asset_code)}`, dir: out ? "out" : "in" };
    }
    default:
      return { text: op.type.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) };
  }
}

// A user's latest activity on the Stellar network, read from Horizon (only when opened).
export function UserActivity({ address, defaultNetwork }: { address: string; defaultNetwork: NetworkId }) {
  const [network, setNetwork] = useState<NetworkId>(defaultNetwork);
  const [rows, setRows] = useState<Row[] | "inactive" | null>(null);
  const [error, setError] = useState<string | null>(null);
  useErrorAlert(error);
  const net = NETWORKS[network];

  useEffect(() => {
    let live = true;
    setRows(null);
    setError(null);
    fetch(`${net.horizonUrl}/accounts/${encodeURIComponent(address)}/operations?order=desc&limit=${LIMIT}`)
      .then(async (res) => {
        if (res.status === 404) return "inactive" as const;
        if (!res.ok) throw new Error();
        const body = (await res.json()) as { _embedded?: { records?: Op[] } };
        return (body._embedded?.records ?? []).map((op) => ({
          id: op.id,
          date: formatDate(Date.parse(op.created_at)),
          hash: op.transaction_hash,
          ...describe(op, address),
        }));
      })
      .then((result) => live && setRows(result))
      .catch(() => live && setError(`Could not read this wallet's activity from ${net.name}. Try again in a moment.`));
    return () => {
      live = false;
    };
  }, [address, net]);

  return (
    <div className="space-y-3 rounded-xl bg-subtle p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" className="inline-flex rounded-lg bg-surface p-0.5">
          {(["testnet", "mainnet"] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={network === id}
              onClick={() => setNetwork(id)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${network === id ? "bg-subtle text-ink" : "text-muted hover:text-ink"}`}
            >
              {id === "testnet" ? "Testnet" : "Mainnet"}
            </button>
          ))}
        </div>
        <a className="text-xs font-medium text-brand hover:underline" href={`${net.explorerUrl}/account/${address}`} target="_blank" rel="noreferrer">
          View all on Stellar Expert ↗
        </a>
      </div>

      {!rows && !error && (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-7 w-full" />
        </div>
      )}
      {rows === "inactive" && <p className="text-sm text-muted">This wallet is not activated on {net.name} yet: it has never received XLM there.</p>}
      {Array.isArray(rows) && rows.length === 0 && <p className="text-sm text-muted">No activity on {net.name} yet.</p>}
      {Array.isArray(rows) && rows.length > 0 && (
        <ul className="divide-y divide-line text-sm">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate">{row.text}</p>
                <p className="text-xs text-muted">{row.date}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {row.amount && (
                  <span className={`font-mono text-xs ${row.dir === "in" ? "text-emerald-600" : row.dir === "out" ? "text-ink" : "text-muted"}`}>
                    {row.dir === "in" ? "+" : row.dir === "out" ? "−" : ""}
                    {row.amount}
                  </span>
                )}
                <a className="text-xs text-muted hover:text-ink" href={`${net.explorerUrl}/tx/${row.hash}`} target="_blank" rel="noreferrer" title="Open on Stellar Expert">
                  ↗<span className="sr-only">Open transaction on Stellar Expert</span>
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
