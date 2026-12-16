import { useEffect, useMemo, useState } from "react";
import { api, type AppUser } from "../lib/api";
import { useErrorAlert } from "./alerts";
import { Card, Skeleton } from "./ui";

// Built from the users list (newest first, 100 per request). It fetches back to the start of the range, at most CAP users.
const PAGE = 100;
const CAP = 2000;
const RANGES = [7, 30, 90] as const;
type Range = (typeof RANGES)[number];
const DAY = 86_400_000;

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

type Loaded = { total: number; users: AppUser[]; capped: boolean; reachedEnd: boolean };

export function UserGrowth({ clientId }: { clientId: string }) {
  const [range, setRange] = useState<Range>(30);
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  useErrorAlert(error);

  // Always loads enough for the longest range, so switching ranges needs no new requests.
  useEffect(() => {
    let cancelled = false;
    const since = startOfDay(Date.now()) - (RANGES[RANGES.length - 1] - 1) * DAY;
    (async () => {
      const users: AppUser[] = [];
      let total = 0;
      let reachedEnd = false;
      for (let offset = 0; offset < CAP; offset += PAGE) {
        const page = await api.listUsers(clientId, PAGE, offset);
        total = page.total;
        users.push(...page.users);
        if (page.users.length < PAGE || offset + PAGE >= page.total) {
          reachedEnd = true;
          break;
        }
        if (page.users[page.users.length - 1].first_seen < since) break;
      }
      const capped = !reachedEnd && users.length >= CAP && users[users.length - 1].first_seen >= since;
      if (!cancelled) setData({ total, users, capped, reachedEnd });
    })().catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "Could not load users."));
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  const days = useMemo(() => {
    if (!data) return [];
    const today = startOfDay(Date.now());
    const first = today - (range - 1) * DAY;
    const counts = new Array<number>(range).fill(0);
    let afterToday = 0;
    for (const u of data.users) {
      const day = startOfDay(u.first_seen);
      if (day > today) afterToday++;
      else if (day >= first) counts[Math.round((day - first) / DAY)]++;
    }
    // Total at the end of each day: everyone, minus those who came later.
    let later = afterToday;
    const totals = new Array<number>(range);
    for (let i = range - 1; i >= 0; i--) {
      totals[i] = data.total - later;
      later += counts[i];
    }
    return counts.map((count, i) => ({ date: first + i * DAY, count, total: totals[i] }));
  }, [data, range]);

  const newInRange = days.reduce((sum, d) => sum + d.count, 0);
  const shown = hover !== null ? days[hover] : null;

  return (
    <Card title="Growth" subtitle="New users per day, and the total number of users.">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-6">
          <Stat label={shown ? new Date(shown.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : `Last ${range} days`} value={shown ? shown.count : newInRange} hint="new users" />
          <Stat label={shown ? "Total that day" : "Total users"} value={shown ? shown.total : (data?.total ?? 0)} hint="users" />
        </div>
        <div role="group" aria-label="Range" className="flex rounded-lg border border-line bg-subtle p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              aria-pressed={r === range}
              className={`h-8 rounded-md px-3 text-xs font-medium transition ${r === range ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      {!data && !error && <Skeleton className="h-56 w-full" />}
      {data && <Chart days={days} hover={hover} onHover={setHover} />}

      {data && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-brand/70" /> New users
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded bg-brand-text" /> Total users
          </span>
          {data.capped && (
            <span>
              Built from the newest {CAP.toLocaleString()} users, so the earliest days may show fewer new users than there were.
            </span>
          )}
        </div>
      )}
    </Card>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
        {value.toLocaleString()} <span className="text-xs font-normal text-muted">{hint}</span>
      </p>
    </div>
  );
}

const W = 600;
const H = 200;
const PAD_TOP = 10;
const PAD_BOTTOM = 20;

function Chart({ days, hover, onHover }: { days: { date: number; count: number; total: number }[]; hover: number | null; onHover: (i: number | null) => void }) {
  const n = days.length;
  const plotH = H - PAD_TOP - PAD_BOTTOM;
  const maxCount = Math.max(1, ...days.map((d) => d.count));
  const minTotal = Math.min(...days.map((d) => d.total));
  const maxTotal = Math.max(...days.map((d) => d.total));
  const span = Math.max(1, maxTotal - minTotal);
  const slot = W / n;
  const barW = Math.max(1, slot * 0.6);
  const x = (i: number) => i * slot + slot / 2;
  const yCount = (c: number) => PAD_TOP + plotH - (c / maxCount) * plotH;
  const yTotal = (t: number) => PAD_TOP + plotH - ((t - minTotal) / span) * plotH * 0.9 - plotH * 0.05;
  const line = days.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${yTotal(d.total).toFixed(1)}`).join(" ");
  const label = (t: number) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  return (
    <div>
    <svg
      viewBox={`0 0 ${W} ${H - PAD_BOTTOM}`}
      className="h-52 w-full"
      preserveAspectRatio="none"
      role="img"
      aria-label={`New users per day over the last ${n} days`}
      onMouseLeave={() => onHover(null)}
    >
      <line x1="0" x2={W} y1={PAD_TOP + plotH} y2={PAD_TOP + plotH} className="stroke-line" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      {days.map((d, i) => (
        <g key={d.date} onMouseEnter={() => onHover(i)}>
          <rect x={i * slot} y={0} width={slot} height={H} fill="transparent" />
          <rect
            x={x(i) - barW / 2}
            y={yCount(d.count)}
            width={barW}
            height={PAD_TOP + plotH - yCount(d.count)}
            rx={Math.min(3, barW / 3)}
            className={hover === i ? "fill-brand" : "fill-brand/60"}
          />
        </g>
      ))}
      <path d={line} fill="none" className="stroke-brand-text" strokeWidth="2" vectorEffect="non-scaling-stroke" pointerEvents="none" />
      {hover !== null && (
        <line x1={x(hover)} x2={x(hover)} y1={PAD_TOP} y2={PAD_TOP + plotH} className="stroke-muted" strokeDasharray="3 3" strokeWidth="1" vectorEffect="non-scaling-stroke" pointerEvents="none" />
      )}
    </svg>
    <div className="mt-1 flex justify-between text-[11px] text-muted">
      <span>{label(days[0].date)}</span>
      <span>{label(days[Math.floor((n - 1) / 2)].date)}</span>
      <span>{label(days[n - 1].date)}</span>
    </div>
    </div>
  );
}
