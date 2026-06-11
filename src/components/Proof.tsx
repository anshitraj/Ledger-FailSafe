// Proof-of-use slot. The recording itself is the operator's job (it needs a real Speculos run);
// this gives it a home and states exactly what the clip must show.

export function Proof() {
  return (
    <section className="scroll-mt-24">
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">proof of use</div>
      <h2 className="font-display text-3xl md:text-4xl font-semibold max-w-2xl">
        Real signing, on the emulated device.
      </h2>
      <p className="text-muted mt-4 max-w-2xl leading-relaxed">
        The proof clip is recorded in LIVE mode, against Speculos. Drop the capture into{" "}
        <span className="font-mono text-text">public/proof.mp4</span> (or a GIF) and it renders here.
      </p>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 mt-8">
        <div
          className="rounded-xl overflow-hidden border border-line bg-black flex items-center justify-center"
          style={{ minHeight: 300 }}
        >
          {/* Swap this placeholder for: <video src="/proof.mp4" controls className="w-full" /> */}
          <div className="text-center px-6 py-16">
            <div className="font-mono text-sm text-muted">public/proof.mp4</div>
            <div className="text-dim text-xs mt-2">
              legit approve → real signature · attack reject → blocked
            </div>
          </div>
        </div>

        <ol className="space-y-3 font-mono text-[13px]">
          {[
            "Start Speculos with the Ethereum app",
            "Run: pay vendor → review on device → approve",
            "Capture the r/s/v signature + tx hash",
            "Run: poisoned invoice → recipient is 0xBAD0…0BAD",
            "Reject on device → verdict banner fires",
          ].map((s, i) => (
            <li key={i} className="flex gap-3 raised rounded-lg p-3">
              <span className="text-amber">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-text">{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
