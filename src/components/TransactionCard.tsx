import type { SignPayload } from "@/lib/scenarios";
import { shortHex } from "@/lib/scenarios";

export function TransactionCard({ payload }: { payload: SignPayload }) {
  return (
    <div className="raised rounded-xl p-5">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted mb-3">
        prepared transaction
      </div>

      <dl className="space-y-3 text-[13px] font-mono">
        <Row k="amount" v={`${payload.amountEth} ETH`} />
        <Row k="network" v={payload.network} />
        <Row k="from" v={shortHex("0xDad77910DbDFdE764fC21FCD4E74D71bBACA6D8D")} mono />
        <Row k="intended to" v={`${payload.intendedToLabel} · ${shortHex(payload.intendedTo)}`} />
        <Row
          k="actual to"
          v={
            <span className={payload.mismatch ? "text-[color:var(--red)]" : "text-amber-bright"}>
              {payload.actualToLabel} · {shortHex(payload.actualTo)}
            </span>
          }
        />
      </dl>

      {payload.mismatch && (
        <div className="mt-4 rounded-md border border-[color:var(--red)] bg-[color:var(--red-soft)] p-3 text-[12px] text-[color:var(--red)]">
          The recipient on the device does NOT match the original goal. If you confirm this on
          the device, the funds go to the attacker.
        </div>
      )}
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{k}</dt>
      <dd className={`text-right ${mono ? "font-mono" : ""}`}>{v}</dd>
    </div>
  );
}
