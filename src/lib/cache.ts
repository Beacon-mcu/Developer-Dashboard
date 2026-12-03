import type { App, AppUser } from "./api";
import { findBySlug, slugsFor } from "./slug";

// A tiny in-memory copy of the developer's apps, so moving between pages feels instant:
// pages show what is cached right away, then refresh it from the server.
let apps: App[] | null = null;
const userTotals = new Map<string, number>();
const userPages = new Map<string, { total: number; users: AppUser[] }>();

export const appsCache = {
  get: (): App[] | null => apps,
  find: (clientId: string): App | null => apps?.find((a) => a.client_id === clientId) ?? null,
  findBySlug: (slug: string): App | null => (apps ? findBySlug(apps, slug) : null),
  // The name-based address segment for an app ("my-app"), the one used in every dashboard link.
  slug: (app: App): string =>
    slugsFor(apps?.some((a) => a.client_id === app.client_id) ? apps : [app, ...(apps ?? [])]).get(app.client_id) ?? app.client_id,
  set: (next: App[]) => void (apps = next),
  upsert: (app: App) => {
    if (!apps) return;
    apps = apps.some((a) => a.client_id === app.client_id)
      ? apps.map((a) => (a.client_id === app.client_id ? app : a))
      : [app, ...apps];
  },
  remove: (clientId: string) => void (apps = apps?.filter((a) => a.client_id !== clientId) ?? null),
  clear: () => void (apps = null),
};

export const appUsersCache = {
  total: (clientId: string) => userTotals.get(clientId),
  setTotal: (clientId: string, total: number) => void userTotals.set(clientId, total),
  page: (clientId: string, page: number) => userPages.get(`${clientId}:${page}`),
  setPage: (clientId: string, page: number, value: { total: number; users: AppUser[] }) => void userPages.set(`${clientId}:${page}`, value),
  clear: () => {
    userTotals.clear();
    userPages.clear();
  },
};
