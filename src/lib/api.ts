const API_URL = import.meta.env.VITE_API_URL;

export type Network = "testnet" | "mainnet";

// A mobile app allowed to open the wallet (React Native). Team ID / certificates link it to Beacon passkeys.
export type AllowedApp =
  | { platform: "ios"; id: string; team_id: string }
  | { platform: "android"; id: string; sha256: string[] };

export type App = {
  client_id: string;
  name: string;
  allowed_origins: string[];
  allowed_apps?: AllowedApp[]; // missing from servers older than the mobile apps change
  allowed_schemes?: string[]; // missing from servers older than the URL schemes change
  auth_methods: string[];
  network: Network;
  created_at: number;
  archived_at?: number | null; // missing from servers older than archiving
  logo_url?: string | null; // branding; missing from servers older than branding
  terms_url?: string | null;
  privacy_url?: string | null;
  notify_domain_changes?: boolean; // missing from servers older than notification settings (treated as on)
};

export type Branding = { logo_url: string; terms_url: string; privacy_url: string };

export type AppUser = {
  address: string;
  email: string | null;
  method?: "google" | "tiktok" | "email" | "passkey" | null; // how they signed in
  passkey_name?: string | null; // the label they gave their sign-in passkey
  first_seen: number;
  last_seen: number;
};

export type PlanInfo = {
  id: string;
  name: string;
  launch: boolean;
  price: { monthly: number; yearly: number } | null;
  limits: { monthlyActiveUsers: number | null; apps: number | null };
  overage: { per: number; price: number } | null;
  networks: string[];
  removePoweredByBeacon: boolean;
  support: string;
  trialDays?: number;
  purchasable: { month: boolean; year: boolean };
};

export type Billing = {
  plan: string;
  status: string | null;
  interval: string | null;
  currentPeriodEnd: number | null;
  cancelAtPeriodEnd: boolean;
  bachs_subscription_id?: string | null;
  limits: { monthlyActiveUsers: number | null; apps: number | null } | null;
  usage: { apps: number; monthlyActiveUsers: number };
  plans: PlanInfo[];
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// The signed-in developer's session, sent as a Bearer token. It lasts 1 hour.
let token: string | null = null;
export const setToken = (value: string | null) => void (token = value);
export const signedIn = () => token !== null;

// Called when the server says the session is gone (401): the app signs the developer out.
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (handler: () => void) => void (onUnauthorized = handler);

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Cannot reach the Beacon server. Check your connection.");
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: unknown };
      if (typeof body.error === "string") message = body.error;
    } catch {
      // keep the default message
    }
    if (res.status === 401 && token) onUnauthorized(); // an expired session, not a failed sign-in
    throw new ApiError(res.status, message);
  }

  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  signInConfig: () => request<{ googleClientId: string; turnstileSiteKey?: string | null }>("/auth/config"),

  login: (idToken: string, turnstileToken?: string) =>
    request<{ session: string; developerId: string; email: string }>("/dev/login", {
      method: "POST",
      body: { idToken, turnstileToken },
    }),

  plans: () => request<{ plans: PlanInfo[] }>("/pricing").then((r) => r.plans),
  billing: () => request<Billing>("/dev/billing"),
  cancelSubscription: () => request<{ ok: true }>("/dev/billing/cancel", { method: "POST", body: {} }),
  billingPortal: () => request<{ url: string }>("/dev/billing/portal", { method: "POST", body: {} }).then((r) => r.url),
  checkout: (plan: string, interval: "month" | "year") =>
    request<{ checkoutUrl: string }>("/dev/billing/checkout", { method: "POST", body: { plan, interval } }).then(
      (r) => r.checkoutUrl,
    ),

  listApps: () => request<{ apps: App[] }>("/dev/apps").then((r) => r.apps),
  listAllApps: () => request<{ apps: App[]; archived?: App[] }>("/dev/apps"),

  createApp: (name: string) =>
    request<{ app: App }>("/dev/apps", { method: "POST", body: { name } }).then((r) => r.app),

  getApp: (clientId: string) => request<{ app: App }>(`/dev/apps/${encodeURIComponent(clientId)}`).then((r) => r.app),

  updateApp: (
    clientId: string,
    changes: Partial<Pick<App, "name" | "allowed_origins" | "allowed_apps" | "allowed_schemes" | "network" | "auth_methods">>,
  ) =>
    request<{ app: App }>(`/dev/apps/${encodeURIComponent(clientId)}`, { method: "PATCH", body: changes }).then(
      (r) => r.app,
    ),

  updateBranding: (clientId: string, branding: Branding) =>
    request<{ app: App }>(`/dev/apps/${encodeURIComponent(clientId)}/branding`, { method: "PUT", body: branding }).then(
      (r) => r.app,
    ),

  setNotifications: (clientId: string, notify_domain_changes: boolean) =>
    request<{ app: App }>(`/dev/apps/${encodeURIComponent(clientId)}/notifications`, {
      method: "PUT",
      body: { notify_domain_changes },
    }).then((r) => r.app),

  archiveApp: (clientId: string) =>
    request<void>(`/dev/apps/${encodeURIComponent(clientId)}/archive`, { method: "POST" }),

  restoreApp: (clientId: string) =>
    request<{ app: App }>(`/dev/apps/${encodeURIComponent(clientId)}/restore`, { method: "POST" }).then((r) => r.app),

  listUsers: (clientId: string, limit: number, offset: number) =>
    request<{ total: number; users: AppUser[] }>(
      `/dev/apps/${encodeURIComponent(clientId)}/users?limit=${limit}&offset=${offset}`,
    ),
};
