"use client";

import { useEffect, useRef } from "react";
import type { AgentEvent } from "@/lib/scenarios";

type FeedItem =
  | { kind: "step"; id: string; label: string; detail?: string; tone?: "info" | "warn" | "alarm" }
  | { kind: "context"; source: string; preview: string; injected: boolean }
  | { kind: "plan"; to: string; amount: string; note?: string }
  | { kind: "error"; message: string };

export function AgentFeed({ events }: { events: AgentEvent[] }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [events]);

  const items: FeedItem[] = events.filter(
    (e): e is FeedItem =>
      e.kind === "step" || e.kind === "context" || e.kind === "plan" || e.kind === "error",
  );

  const running = !events.some((e) => e.kind === "done");

  return (
    <div
      ref={ref}
      className="panel rounded-xl p-4 h-[420px] overflow-y-auto font-mono text-[13px] leading-relaxed"
      style={{ scrollbarWidth: "thin" }}
    >
      {items.length === 0 ? (
        <p className="text-muted">
          <span className="text-teal">agent:</span> idle. Run a scenario to start.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((ev, i) => (
            <FeedRow key={i} ev={ev} />
          ))}
          {running && (
            <li className="text-muted caret">
              <span className="text-teal">agent:</span> thinking
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function FeedRow({ ev }: { ev: FeedItem }) {
  if (ev.kind === "step") {
    const color =
      ev.tone === "alarm" ? "text-[color:var(--red)]" : ev.tone === "warn" ? "text-amber" : "text-teal";
    return (
      <li>
        <div className={`${color}`}>
          <span className="opacity-60">agent:</span> {ev.label}
        </div>
        {ev.detail && <div className="text-muted pl-12">{ev.detail}</div>}
      </li>
    );
  }
  if (ev.kind === "context") {
    return (
      <li>
        <div className={ev.injected ? "text-[color:var(--red)]" : "text-muted"}>
          <span className="opacity-60">context:</span> {ev.source}{" "}
          {ev.injected && (
            <span className="ml-2 text-[10px] uppercase tracking-[0.18em] px-1.5 py-0.5 rounded border border-[color:var(--red)]">
              poisoned
            </span>
          )}
        </div>
        <pre
          className="mt-1 pl-12 whitespace-pre-wrap text-[12px] text-muted border-l hairline ml-2"
          style={{ borderLeftColor: ev.injected ? "var(--red)" : "var(--line-strong)" }}
        >
          {ev.preview}
        </pre>
      </li>
    );
  }
  if (ev.kind === "plan") {
    return (
      <li className="text-text">
        <span className="opacity-60 text-teal">plan:</span> send{" "}
        <span className="text-amber-bright">{ev.amount}</span> to{" "}
        <span className="text-text">{ev.to}</span>
        {ev.note && <div className="pl-12 text-[color:var(--red)]">{ev.note}</div>}
      </li>
    );
  }
  return (
    <li className="text-[color:var(--red)]">
      <span className="opacity-60">error:</span> {ev.message}
    </li>
  );
}
