import type { BeaconAuth } from "@beaconmcu/auth";
import { signedIn } from "./api";

// The Playground's signed-in wallet, kept while the developer looks at other pages, so coming back is instant.
const KEEP_MS = 10 * 60_000;

let kept: { key: string; beacon: BeaconAuth; timer: ReturnType<typeof setTimeout> } | null = null;

export function keepWallet(key: string, beacon: BeaconAuth): void {
  closeKeptWallet();
  if (!signedIn() || !beacon.getAddress()) return beacon.destroy();
  kept = { key, beacon, timer: setTimeout(closeKeptWallet, KEEP_MS) };
}

// The kept wallet for the same app and settings, or null. Any other one is closed.
export function takeKeptWallet(key: string): BeaconAuth | null {
  if (!kept) return null;
  const { key: keptKey, beacon, timer } = kept;
  clearTimeout(timer);
  kept = null;
  if (keptKey === key && beacon.getAddress()) return beacon;
  beacon.destroy();
  return null;
}

export function closeKeptWallet(): void {
  if (!kept) return;
  clearTimeout(kept.timer);
  kept.beacon.destroy();
  kept = null;
}
