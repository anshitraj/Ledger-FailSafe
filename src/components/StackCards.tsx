// Honest credibility cards: which real Ledger Agent Stack pieces this build sits on, and a link
// to each doc. No endorsement implied — these are the tools, used as documented.

const CARDS = [
  {
    n: "01",
    title: "DMK + Ethereum signer",
    href: "https://developers.ledger.com/docs/device-interaction/getting-started",
    body: "The agent assembles an unsigned Sepolia transaction; the Device Management Kit hands the RLP to the Ledger Ethereum app over the Speculos transport and returns a real r/s/v signature.",
    foot: "@ledgerhq/device-management-kit · device-signer-kit-ethereum",
  },
  {
    n: "02",
    title: "Human-in-the-loop gate",
    href: "https://developers.ledger.com/docs/ai-tools/ledger-dmk-skills",
    body: "DMK’s signing flow pauses for on-device confirmation. The transaction is only signed when a button is pressed on the trusted display — never by the agent, never by the server.",
    foot: "DeviceAction · UserInteractionRequired.SignTransaction",
  },
  {
    n: "03",
    title: "Speculos device emulator",
    href: "https://github.com/LedgerHQ/speculos",
    body: "With no physical Ledger, Speculos runs the real device firmware and screen. The signature is genuine; if Speculos isn’t running the app shows DEMO mode and refuses to fake one.",
    foot: "ghcr.io/ledgerhq/speculos · http://127.0.0.1:5000",
  },
];

export function StackCards() {
  return (
    <section className="scroll-mt-24">
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">how it&apos;s built</div>
      <h2 className="font-display text-3xl md:text-4xl font-semibold max-w-2xl">
        Built on the Ledger Agent Stack — used as documented.
      </h2>

      <div className="grid md:grid-cols-3 gap-4 mt-8">
        {CARDS.map((c) => (
          <a
            key={c.n}
            href={c.href}
            target="_blank"
            rel="noopener noreferrer"
            className="raised rounded-xl p-5 block group hover:border-amber transition-colors"
          >
            <div className="flex items-baseline justify-between mb-3">
              <span className="font-mono text-xs text-amber">{c.n}</span>
              <span className="text-muted text-xs group-hover:text-amber transition-colors">docs ↗</span>
            </div>
            <div className="font-display text-lg font-medium mb-2">{c.title}</div>
            <p className="text-sm text-muted leading-relaxed mb-4">{c.body}</p>
            <div className="font-mono text-[11px] text-dim border-t border-line pt-3">{c.foot}</div>
          </a>
        ))}
      </div>
    </section>
  );
}
