// Footer with the legally-required disclosure surface and honest project framing.

const REPOS = [
  { label: "Ledger agent-skills", href: "https://github.com/LedgerHQ/agent-skills" },
  { label: "developer-ai-skills", href: "https://github.com/LedgerHQ/developer-ai-skills" },
  { label: "Speculos", href: "https://github.com/LedgerHQ/speculos" },
  { label: "AI tools docs", href: "https://developers.ledger.com/docs/ai-tools/overview" },
];

export function Footer() {
  return (
    <footer className="border-t border-line mt-4 pt-10">
      <div className="flex flex-wrap items-start justify-between gap-8">
        <div className="max-w-md">
          <div className="font-display text-lg font-semibold">FAILSAFE</div>
          <p className="text-sm text-muted mt-2 leading-relaxed">
            An independent student project built with the Ledger Agent Stack. Not an official
            Ledger product; not affiliated with or endorsed by Ledger. Testnet only — a
            demonstration, not a security or financial claim.
          </p>
          <p className="mt-3 font-mono text-sm">
            <span className="text-amber-bright">#Sponsored</span>{" "}
            <span className="text-muted">·</span>{" "}
            <span className="text-amber-bright">#LedgerSponsor</span>{" "}
            <span className="text-muted">— paid collaboration disclosure</span>
          </p>
        </div>

        <nav className="flex flex-col gap-2 text-sm">
          {REPOS.map((r) => (
            <a
              key={r.href}
              href={r.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted hover:text-amber transition-colors"
            >
              {r.label} ↗
            </a>
          ))}
        </nav>
      </div>

      <div className="text-[11px] text-dim mt-10">
        Bounty BNT-0038 · “Build &amp; Show with the Ledger Agent Stack”.
      </div>
    </footer>
  );
}
