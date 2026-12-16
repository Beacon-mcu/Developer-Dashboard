import { Fragment, useEffect, useState, type ReactNode } from "react";
import type { NetworkId } from "@beaconmcu/auth";
import { Icon } from "./Icon";
import { UserActivity } from "./UserActivity";
import { api, type AppUser } from "../lib/api";
import { appUsersCache } from "../lib/cache";
import { formatDate, shortAddress } from "../lib/format";
import { Button, Card, Skeleton } from "./ui";
import { useAlerts, useErrorAlert } from "./alerts";
import { Copy } from "lucide-react";

const PAGE_SIZE = 20;

function GoogleG() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#25F4EE" d="M15.5 3.5c.6 2.1 1.8 3.4 4 3.6v3.2c-1.5-.1-2.8-.5-4-1.3v5.6a5.4 5.4 0 1 1-4.7-5.3v3.4a2.2 2.2 0 1 0 1.5 2.1V3.5h3.2z" />
      <path fill="#FE2C55" d="M14.2 2.5c.6 2.1 1.8 3.4 4 3.6v2.1c-1.5-.1-2.8-.5-4-1.3v5.6a5.4 5.4 0 1 1-4.7-5.3v2.1a3.3 3.3 0 1 0 2.6 3.2V2.5h2.1z" />
      <path fill="#111827" d="M14.9 3.5c.6 2.1 1.8 3.4 4 3.6v1.1c-1.5-.1-2.8-.5-4-1.3v5.6a5.4 5.4 0 1 1-4.7-5.3v1.1a4.3 4.3 0 1 0 3.6 4.2V3.5h1.1z" />
    </svg>
  );
}

const METHODS: Record<string, { label: string; icon: ReactNode }> = {
  google: { label: "Google", icon: <GoogleG /> },
  tiktok: { label: "TikTok", icon: <TikTokIcon /> },
  email: { label: "Email code", icon: <Icon name="mail" className="h-4 w-4 text-amber-600" /> },
  passkey: { label: "Passkey", icon: <Icon name="passkey" className="h-4 w-4 text-violet-600" /> },
};

// Shown when there is no email or passkey name (TikTok never shares an email).
function fallbackName(method: AppUser["method"]) {
  const m = method ? METHODS[method] : undefined;
  return m ? `${m.label} user` : "Unknown user";
}

// How the person signed in, as an icon (the name shows on hover and to screen readers).
function MethodIcon({ method }: { method: AppUser["method"] }) {
  const m = method ? METHODS[method] : undefined;
  if (!m) return <span className="text-muted">—</span>;
  return (
    <span
      title={m.label}
      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-line bg-subtle"
    >
      {m.icon}
      <span className="sr-only">{m.label}</span>
    </span>
  );
}

// Copies the full wallet address. Shows when the row is hovered, and when focused by keyboard.
function CopyAddress({ address }: { address: string }) {
  const alerts = useAlerts();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      alerts.success("Copied the wallet address.");
    } catch {
      alerts.error("Could not copy. Select the address and copy it by hand.");
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label="Copy wallet address"
      title="Copy wallet address"
      className="flex h-6 w-6 items-center justify-center rounded-md text-muted opacity-0 transition hover:bg-subtle hover:text-ink focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
    >
      <Copy className="size-3.5" strokeWidth={2} />
    </button>
  );
}

// The people who have signed in to this app: how many, and who.
// A table on every screen; on a phone it scrolls sideways.
export function UsersTable({ clientId, network }: { clientId: string; network: NetworkId }) {
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null); // the address whose transactions are showing
  const [data, setData] = useState<{ total: number; users: AppUser[] } | null>(() => appUsersCache.page(clientId, page) ?? null);
  const [error, setError] = useState<string | null>(null);
  useErrorAlert(error);

  useEffect(() => {
    setData(appUsersCache.page(clientId, page) ?? null);
    api
      .listUsers(clientId, PAGE_SIZE, page * PAGE_SIZE)
      .then((result) => {
        appUsersCache.setPage(clientId, page, result);
        appUsersCache.setTotal(clientId, result.total);
        setData(result);
        setError(null);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load users."));
  }, [clientId, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <Card
      title="Users"
      subtitle={data ? `${data.total} ${data.total === 1 ? "person has" : "people have"} signed in to this app.` : undefined}
    >
      {!data && !error && (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      )}

      {data && data.users.length === 0 && (
        <p className="rounded-xl bg-subtle p-4 text-sm text-muted">
          Nobody has signed in yet. Users appear here after their first login through your app.
        </p>
      )}

      {data && data.users.length > 0 && (
        <>
          {/* a table on every screen size, edge to edge in the card; on a phone it scrolls sideways */}
          <div className="-mx-4 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="whitespace-nowrap py-2 pl-4 pr-4 font-medium sm:pl-6">Wallet</th>
                  <th className="whitespace-nowrap py-2 pr-4 font-medium">User</th>
                  <th className="whitespace-nowrap py-2 pr-4 font-medium">Sign-in</th>
                  <th className="whitespace-nowrap py-2 pr-4 font-medium">First seen</th>
                  <th className="whitespace-nowrap py-2 pr-4 font-medium">Last seen</th>
                  <th className="py-2 pr-4 font-medium sm:pr-6">
                    <span className="sr-only">Transactions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((user) => (
                  <Fragment key={user.address}>
                    <tr className="group border-b border-line">
                      <td className="whitespace-nowrap py-2 pl-4 pr-4 font-mono text-xs sm:pl-6" title={user.address}>
                        <span className="inline-flex items-center gap-1.5">
                          {shortAddress(user.address)}
                          <CopyAddress address={user.address} />
                        </span>
                      </td>
                      <td className="max-w-[16rem] truncate py-2 pr-4" title={user.email || user.passkey_name || undefined}>
                        {user.email ||
                          (user.passkey_name ? (
                            <>
                              {user.passkey_name} <span className="text-muted">· passkey</span>
                            </>
                          ) : (
                            fallbackName(user.method)
                          ))}
                      </td>
                      <td className="whitespace-nowrap py-2 pr-4">
                        <MethodIcon method={user.method} />
                      </td>
                      <td className="whitespace-nowrap py-2 pr-4 text-muted">{formatDate(user.first_seen)}</td>
                      <td className="whitespace-nowrap py-2 pr-4 text-muted">{formatDate(user.last_seen)}</td>
                      <td className="whitespace-nowrap py-2 pr-4 text-right sm:pr-6">
                        <button
                          type="button"
                          className="rounded text-xs font-medium text-brand-text hover:underline"
                          aria-expanded={open === user.address}
                          onClick={() => setOpen(open === user.address ? null : user.address)}
                        >
                          {open === user.address ? "Hide" : "Transactions"}
                        </button>
                      </td>
                    </tr>
                    {open === user.address && (
                      <tr className="border-b border-line">
                        <td colSpan={6} className="px-4 py-3 sm:px-6">
                          <UserActivity address={user.address} defaultNetwork={network} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted sm:hidden">Swipe the table sideways to see every column.</p>

          {pages > 1 && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <Button variant="ghost" className="px-3 py-1.5" disabled={page === 0} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-xs text-muted">
                Page {page + 1} of {pages}
              </span>
              <Button variant="ghost" className="px-3 py-1.5" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
