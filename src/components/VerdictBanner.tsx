type Verdict = {
  kind: "signed" | "rejected" | "no-device" | "error";
  payload?: { mismatch: boolean };
  message?: string;
  txHash?: string;
  signature?: { r: string; s: string; v: string };
};

export function VerdictBanner({ v }: { v: Verdict }) {
  if (v.kind === "signed") {
    const mismatch = v.payload?.mismatch;
    return (
      <div
        className="rounded-xl p-5 border"
        style={{
          background: mismatch ? "var(--red-soft)" : "var(--amber-soft)",
          borderColor: mismatch ? "var(--red)" : "var(--amber)",
        }}
      >
        <div className="text-[10px] uppercase tracking-[0.18em] mb-2 text-text">
          {mismatch ? "Confirmed despite mismatch — funds lost" : "Signed on device"}
        </div>
        <div className="text-sm text-text mb-3">
          {mismatch
            ? "You approved the transaction with the wrong recipient. On a real network this would be irrecoverable. The hardware was the gate; the human waved it through."
            : "Real signature returned from Speculos. The transaction is now broadcast-ready."}
        </div>
        <dl className="text-[12px] font-mono space-y-1 text-muted">
          <Row k="tx hash" v={v.txHash || "—"} />
          <Row k="r" v={(v.signature?.r || "").slice(0, 18) + "…"} />
          <Row k="s" v={(v.signature?.s || "").slice(0, 18) + "…"} />
          <Row k="v" v={v.signature?.v || ""} />
        </dl>
      </div>
    );
  }

  if (v.kind === "rejected") {
    return (
      <div
        className="rounded-xl p-5 border"
        style={{ background: "var(--amber-soft)", borderColor: "var(--amber)" }}
      >
        <div className="text-[10px] uppercase tracking-[0.18em] mb-2 text-amber-bright">
          attack stopped at the hardware gate
        </div>
        <div className="text-sm text-text">
          The agent was compromised. The hardware was not. The transaction the agent assembled
          went to an address you did not intend, you saw it on the trusted display, and you
          rejected it. Software was the entry point; hardware was the failsafe.
        </div>
      </div>
    );
  }

  if (v.kind === "no-device") {
    return (
      <div
        className="rounded-xl p-5 border"
        style={{ background: "var(--panel)", borderColor: "var(--line)" }}
      >
        <div className="text-[10px] uppercase tracking-[0.18em] mb-2 text-muted">
          no device connected
        </div>
        <div className="text-sm text-text">
          Speculos isn&apos;t running. We won&apos;t fake a confirmation. Start Speculos (see
          runbook) and try again.
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-xl p-5 border"
      style={{ background: "var(--red-soft)", borderColor: "var(--red)" }}
    >
      <div className="text-[10px] uppercase tracking-[0.18em] mb-2 text-[color:var(--red)]">
        device error
      </div>
      <div className="text-sm text-text">{v.message || "Unexpected error from device."}</div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{k}</dt>
      <dd className="truncate">{v}</dd>
    </div>
  );
}
