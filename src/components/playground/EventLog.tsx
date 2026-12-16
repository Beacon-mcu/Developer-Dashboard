import { useEffect, useRef } from "react";
import type { LogEntry, LogKind } from "./usePlayground";

const COLOR: Record<LogKind, string> = {
  event: "text-log-event",
  call: "text-log-call",
  ok: "text-log-ok",
  error: "text-log-error",
};

// A live feed of what the SDK is doing: calls, answers and events. It follows the theme, like the code blocks.
export function EventLog({ logs, onClear }: { logs: LogEntry[]; onClear: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);

  // Keep the newest line in view, without moving the page.
  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [logs.length]);

  return (
    <section className="flex h-80 min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface xl:h-0 xl:min-h-full">
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
        <h2 className="text-sm font-medium text-ink">Live log</h2>
        <button
          type="button"
          onClick={onClear}
          disabled={logs.length === 0}
          className="rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:bg-subtle hover:text-ink disabled:opacity-50"
        >
          Clear
        </button>
      </div>
      <div ref={boxRef} className="min-h-0 flex-1 space-y-1.5 overflow-auto bg-code px-4 py-3 font-mono text-xs leading-relaxed">
        {logs.length === 0 && <p className="text-code-muted">Nothing yet. Log in to get started.</p>}
        {logs.map((entry) => (
          <p key={entry.id} className="flex gap-3">
            <span className="shrink-0 text-code-muted">{entry.time}</span>
            <span className={`w-10 shrink-0 ${COLOR[entry.kind]}`}>{entry.kind}</span>
            <span className="min-w-0 text-code-ink [overflow-wrap:anywhere]">{entry.text}</span>
          </p>
        ))}
      </div>
    </section>
  );
}
