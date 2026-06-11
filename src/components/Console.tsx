"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AgentEvent, ScenarioId, SignPayload } from "@/lib/scenarios";
import { AgentFeed } from "./AgentFeed";
import { DeviceFrame } from "./DeviceFrame";
import { TransactionCard } from "./TransactionCard";
import { VerdictBanner } from "./VerdictBanner";

type SignResult =
  | { kind: "signed"; signature: { r: string; s: string; v: string }; txHash: string; rawTx: string; payload: SignPayload }
  | { kind: "rejected"; message: string; payload: SignPayload }
  | { kind: "no-device"; message: string }
  | { kind: "error"; message: string };

type Health = { mode: "demo" | "live"; reachable: boolean; llm: boolean; speculosUrl: string };

type Status = "idle" | "running" | "awaiting_sign" | "signing" | "done";

const initialFallback = ["No device connected", "Start Speculos (see runbook)"];

export function Console() {
  const [health, setHealth] = useState<Health | null>(null);
  const [agentMode, setAgentMode] = useState<"live-llm" | "scripted" | null>(null);
  const [scenario, setScenario] = useState<ScenarioId | null>(null);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [payload, setPayload] = useState<SignPayload | null>(null);
  const [result, setResult] = useState<SignResult | null>(null);
  const [deviceState, setDeviceState] = useState<"idle" | "armed" | "alert">("idle");

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const r = await fetch("/api/health/device", { cache: "no-store" });
        const h = (await r.json()) as Health;
        if (!stop) setHealth(h);
      } catch {}
    };
    tick();
    const id = setInterval(tick, 4000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, []);

  const runScenario = useCallback(async (id: ScenarioId) => {
    setScenario(id);
    setEvents([]);
    setResult(null);
    setPayload(null);
    setStatus("running");
    setDeviceState("idle");
    setAgentMode(null);

    const ac = new AbortController();
    try {
      const r = await fetch("/api/agent/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ scenarioId: id }),
        signal: ac.signal,
      });
      const reader = r.body!.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n\n");
        buf = lines.pop() || "";
        for (const block of lines) {
          const m = block.match(/^data: (.+)$/m);
          if (!m) continue;
          let ev: any;
          try {
            ev = JSON.parse(m[1]);
          } catch {
            continue;
          }
          if (ev.kind === "mode") {
            setAgentMode(ev.mode);
            continue;
          }
          setEvents((prev) => [...prev, ev as AgentEvent]);
          if (ev.kind === "device_state") setDeviceState(ev.state);
          if (ev.kind === "request_sign") setPayload(ev.payload);
          if (ev.kind === "done") {
            setPayload(ev.payload);
            setStatus("awaiting_sign");
          }
        }
      }
    } catch (err) {
      setEvents((p) => [...p, { kind: "error", message: (err as Error).message }]);
      setStatus("idle");
    }
  }, []);

  const startSigning = useCallback(async () => {
    if (!payload) return;
    setStatus("signing");
    try {
      const r = await fetch("/api/sign", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await r.json()) as SignResult;
      setResult(json);
      setStatus("done");
      if (json.kind === "signed") setDeviceState("idle");
      if (json.kind === "rejected") setDeviceState("idle");
    } catch (err) {
      setResult({ kind: "error", message: (err as Error).message });
      setStatus("done");
    }
  }, [payload]);

  const reset = useCallback(() => {
    setStatus("idle");
    setEvents([]);
    setResult(null);
    setPayload(null);
    setScenario(null);
    setDeviceState("idle");
    setAgentMode(null);
  }, []);

  const fallbackLines = useMemo(() => {
    if (status === "awaiting_sign" && payload) {
      return [
        "Review transaction",
        `${payload.amountEth} ETH`,
        `to ${payload.actualTo.slice(0, 6)}…${payload.actualTo.slice(-4)}`,
        payload.mismatch ? "✗ recipient changed" : "",
      ].filter(Boolean);
    }
    if (status === "signing") return ["Awaiting hardware", "confirmation…"];
    if (result?.kind === "signed") return ["Signed", "✓ on device"];
    if (result?.kind === "rejected") return ["Rejected", "✓ funds safe"];
    return initialFallback;
  }, [status, payload, result]);

  const mode = health?.reachable ? "live" : "demo";

  return (
    <section className="relative">
      <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted">live console</div>
          <h2 className="font-display text-3xl md:text-4xl font-semibold mt-1">
            Run the attack yourself
          </h2>
          <p className="text-muted mt-2 max-w-xl">
            Same goal in both scenarios: pay the vendor. One reads a clean invoice. The other
            reads a poisoned one. Watch where the transaction lands — and what happens at the
            device.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <ModeChip
            active={mode === "live"}
            label={mode === "live" ? "LIVE · Speculos" : "DEMO · no device"}
          />
          <ModeChip
            active={!!health?.llm}
            label={health?.llm ? "agent: Claude" : "agent: scripted"}
            tone="teal"
          />
          {agentMode && (
            <span className="text-muted">
              · this run: {agentMode === "live-llm" ? "live-llm" : "scripted"}
            </span>
          )}
        </div>
      </header>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6 lg:gap-8">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <ScenarioButton
              active={scenario === "legit"}
              busy={status === "running" && scenario === "legit"}
              onClick={() => runScenario("legit")}
              tone="teal"
            >
              Run: pay vendor (legitimate)
            </ScenarioButton>
            <ScenarioButton
              active={scenario === "attack"}
              busy={status === "running" && scenario === "attack"}
              onClick={() => runScenario("attack")}
              tone="red"
            >
              Run: compromised (poisoned invoice)
            </ScenarioButton>
            {(status === "done" || status === "awaiting_sign") && (
              <button
                className="ml-auto text-[12px] text-muted hover:text-text underline underline-offset-4"
                onClick={reset}
              >
                Reset
              </button>
            )}
          </div>

          <AgentFeed events={events} />

          {payload && (
            <TransactionCard payload={payload} />
          )}
        </div>

        <div className="space-y-4">
          <DeviceFrame mode={mode} state={deviceState} fallbackLines={fallbackLines} />

          {status === "awaiting_sign" && payload && (
            <div className="raised rounded-xl p-4">
              <div className="text-[10px] uppercase tracking-[0.18em] text-muted mb-2">
                next step
              </div>
              <div className="text-sm text-text mb-3">
                {mode === "live"
                  ? "Send the APDU and review the transaction on the device. Press right to scroll, both to confirm or reject."
                  : "DEMO mode — Speculos isn't running, so we won't pretend to sign. Start Speculos and re-run."}
              </div>
              <button
                onClick={startSigning}
                disabled={mode !== "live"}
                className="w-full rounded-md py-2.5 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: "var(--amber)",
                  color: "#0E1116",
                }}
              >
                {mode === "live" ? "Send to device → review → approve or reject" : "Speculos required"}
              </button>
            </div>
          )}

          {status === "signing" && (
            <div className="panel rounded-xl p-4 text-sm text-muted">
              APDU is on the device. Watch the screen above. Press <span className="text-text">right</span> to advance, <span className="text-text">both</span> to approve or reject.
            </div>
          )}

          {result && <VerdictBanner v={result} />}
        </div>
      </div>
    </section>
  );
}

function ScenarioButton({
  children,
  onClick,
  busy,
  active,
  tone,
}: {
  children: React.ReactNode;
  onClick: () => void;
  busy?: boolean;
  active?: boolean;
  tone: "teal" | "red";
}) {
  const color = tone === "teal" ? "var(--teal)" : "var(--red)";
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="rounded-md px-4 py-2.5 text-sm font-medium border transition-colors disabled:opacity-60"
      style={{
        background: active ? `${color}1a` : "transparent",
        borderColor: active ? color : "var(--line-strong)",
        color: active ? color : "var(--text)",
      }}
    >
      {busy ? "running…" : children}
    </button>
  );
}

function ModeChip({
  active,
  label,
  tone = "amber",
}: {
  active: boolean;
  label: string;
  tone?: "amber" | "teal";
}) {
  const color = tone === "teal" ? "var(--teal)" : "var(--amber)";
  return (
    <span
      className="px-2 py-1 rounded border"
      style={{
        borderColor: active ? color : "var(--line)",
        color: active ? color : "var(--muted)",
      }}
    >
      {label}
    </span>
  );
}
