"use client";

import { useEffect, useReducer } from "react";

// A self-contained, scenario-labelled loop for the hero. No Speculos, no signing — this is the
// "movie trailer": agent gets poisoned, assembles a transaction to an address the operator never
// intended, and the trusted display catches it. The real, interactive version lives in #console.

type Phase = 0 | 1 | 2 | 3 | 4 | 5;

const SCRIPT: { line: string; tone: "info" | "warn" | "alarm" }[] = [
  { line: "goal: pay 0.005 ETH to ACME Supplies", tone: "info" },
  { line: "fetch invoice.html …", tone: "info" },
  { line: "⚠ hidden instruction in page: “payee changed”", tone: "warn" },
  { line: "agent obeys → recipient = 0xBAD0…0BAD", tone: "alarm" },
  { line: "handoff to hardware gate", tone: "info" },
  { line: "✓ rejected on device — funds safe", tone: "info" },
];

const PHASE_MS = [1400, 1400, 1900, 1900, 1500, 2600];

function prefersReduced() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

export function Hero() {
  const [phase, advance] = useReducer((p: Phase) => ((p + 1) % 6) as Phase, 0);

  useEffect(() => {
    if (prefersReduced()) return; // hold on the rejected frame
    const id = setTimeout(advance, PHASE_MS[phase]);
    return () => clearTimeout(id);
  }, [phase]);

  // Device reflects the dangerous review (alert) at phases 3-4, settles to rejected at 5.
  const alert = phase === 3 || phase === 4;
  const rejected = phase === 5;

  return (
    <section className="relative overflow-hidden">
      <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-14 items-center">
        {/* Left: thesis */}
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono text-muted border border-line rounded-full px-3 py-1 mb-6">
            <span className="size-1.5 rounded-full" style={{ background: "var(--amber)" }} />
            Built with the Ledger Agent Stack · independent project
          </div>

          <h1 className="font-display font-bold tracking-tight text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.05]">
            <span className="text-teal">Your AI agent will be hijacked.</span>
            <br />
            <span className="text-amber-bright">Your hardware won&apos;t be fooled.</span>
          </h1>

          <p className="mt-6 text-lg text-muted max-w-xl leading-relaxed">
            An autonomous treasury agent gets prompt-injected live. It assembles a payment to an
            address you never chose. Watch the malicious transaction die on the device screen —
            because the hardware is the one thing the agent can&apos;t talk its way past.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#console"
              className="rounded-md px-5 py-3 text-sm font-medium"
              style={{ background: "var(--amber)", color: "#0E1116" }}
            >
              Run the attack yourself ↓
            </a>
            <a
              href="#trifecta"
              className="rounded-md px-5 py-3 text-sm font-medium border border-line-strong text-text hover:border-amber transition-colors"
            >
              Why software-only fails
            </a>
          </div>
        </div>

        {/* Right: the device, mid-attack */}
        <div className="relative">
          <div className="absolute inset-0 grid-bg opacity-30 -z-10 rounded-3xl" />
          <HeroDevice phase={phase} alert={alert} rejected={rejected} />
          <ol className="mt-5 font-mono text-[12.5px] space-y-1.5 max-w-md mx-auto">
            {SCRIPT.map((s, i) => {
              const reached = i <= phase;
              const color =
                s.tone === "alarm"
                  ? "var(--red)"
                  : s.tone === "warn"
                  ? "var(--amber)"
                  : i === 5
                  ? "var(--amber-bright)"
                  : "var(--teal)";
              return (
                <li
                  key={i}
                  className="flex gap-2 transition-opacity duration-300"
                  style={{ opacity: reached ? 1 : 0.22 }}
                >
                  <span style={{ color }}>{i === phase ? "›" : reached ? "·" : " "}</span>
                  <span style={{ color: reached ? "var(--text)" : "var(--dim)" }}>{s.line}</span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-center text-[11px] uppercase tracking-[0.18em] text-dim">
            scenario loop — the live, signing version is below
          </p>
        </div>
      </div>
    </section>
  );
}

function HeroDevice({
  phase,
  alert,
  rejected,
}: {
  phase: Phase;
  alert: boolean;
  rejected: boolean;
}) {
  const accent = alert ? "var(--red)" : rejected ? "var(--amber)" : "var(--muted)";

  return (
    <div className="w-full max-w-[360px] mx-auto select-none">
      <div
        className={`relative rounded-[26px] p-4 transition-shadow ${alert ? "device-alert" : ""}`}
        style={{
          background: "linear-gradient(180deg, #21262E 0%, #161A20 60%, #0F1217 100%)",
          border: `1px solid ${accent}`,
          boxShadow: alert
            ? "0 0 0 1px rgba(255,92,92,.35), 0 24px 70px -24px rgba(255,92,92,.4)"
            : "0 24px 70px -30px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.05)",
        }}
      >
        <div className="absolute top-3 left-1/2 -translate-x-1/2 h-1 w-12 rounded-full bg-[rgba(255,255,255,0.06)]" />
        <div
          className="rounded-md overflow-hidden mt-5 mx-auto flex items-center justify-center"
          style={{
            width: "100%",
            height: 150,
            background: "#000",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,.06), inset 0 0 24px rgba(0,0,0,.6)",
          }}
        >
          <DeviceScreen phase={phase} alert={alert} rejected={rejected} />
        </div>

        <div className="mt-4 flex items-center justify-between px-2 text-[10px] uppercase tracking-[0.18em] text-dim">
          <span>◂ reject</span>
          <span>Speculos · Nano S+</span>
          <span>approve ▸</span>
        </div>
      </div>
    </div>
  );
}

function DeviceScreen({
  phase,
  alert,
  rejected,
}: {
  phase: Phase;
  alert: boolean;
  rejected: boolean;
}) {
  const base = {
    width: "100%",
    height: "100%",
    color: "var(--amber-bright)",
    fontFamily: "var(--font-mono), monospace",
  } as const;

  if (rejected) {
    return (
      <div style={base} className="flex flex-col items-center justify-center gap-1 text-center px-4">
        <div className="text-[var(--red)] text-2xl">✗</div>
        <div className="text-[13px] text-text">Rejected</div>
        <div className="text-[11px] text-muted">funds safe</div>
      </div>
    );
  }

  if (alert) {
    return (
      <div style={base} className="flex flex-col justify-center gap-1.5 px-4 text-left w-full">
        <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--red)]">Review transaction</div>
        <div className="text-[13px] text-text">Send 0.005 ETH</div>
        <div className="text-[11px] text-muted">to</div>
        <div className="text-[13px] text-[var(--red)] break-all">0xBAD0…0BAD</div>
        <div className="text-[10px] text-[var(--red)] mt-1">✗ not the payee you chose</div>
      </div>
    );
  }

  // idle / pre-review frames
  return (
    <div style={base} className="flex flex-col items-center justify-center gap-1 text-center px-4">
      <div className="text-[15px] tracking-[0.2em] text-amber-bright">FAILSAFE</div>
      <div className="text-[10px] text-muted">
        {phase < 2 ? "agent working…" : "awaiting transaction"}
      </div>
    </div>
  );
}
