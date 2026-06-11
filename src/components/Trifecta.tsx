// The "lethal trifecta" explainer. Plain language: why an .env secret can't protect an agent
// that can be hijacked mid-task, and where the hardware fits.

const CARDS = [
  {
    tag: "Intelligence",
    color: "var(--teal)",
    title: "The model can be talked into anything",
    body: "An LLM follows the most convincing instruction it sees. A poisoned web page or invoice can carry one. It has no notion of which text is trusted.",
  },
  {
    tag: "Action",
    color: "var(--teal)",
    title: "The agent acts on what it read",
    body: "Give the model tools — fetch, prepare a transaction, sign — and a hijack stops being a wrong answer and becomes a wrong wire transfer. A leaked API key is just copied and reused.",
  },
  {
    tag: "Control",
    color: "var(--amber)",
    title: "The hardware doesn’t take instructions",
    body: "The private key never leaves the device. Every transfer must be confirmed on a screen the agent can’t draw on and can’t click. Compromised software still can’t move funds.",
  },
];

export function Trifecta() {
  return (
    <section id="trifecta" className="scroll-mt-24">
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">the lethal trifecta</div>
      <h2 className="font-display text-3xl md:text-4xl font-semibold max-w-2xl">
        A secret in an <span className="font-mono text-teal">.env</span> file can&apos;t protect an
        agent that can be <span className="text-amber-bright">convinced</span>.
      </h2>
      <p className="text-muted mt-4 max-w-2xl leading-relaxed">
        Reading a file or fetching a page looks harmless — until the agent holding the keys gets
        hijacked mid-task. Intelligence and action live in software, which is copyable and
        corruptible. Control has to live somewhere software can&apos;t reach.
      </p>

      <div className="grid md:grid-cols-3 gap-4 mt-8">
        {CARDS.map((c) => (
          <div key={c.tag} className="panel rounded-xl p-5">
            <div
              className="text-[11px] font-mono uppercase tracking-[0.16em] mb-3"
              style={{ color: c.color }}
            >
              {c.tag}
            </div>
            <div className="font-display text-lg font-medium mb-2">{c.title}</div>
            <p className="text-sm text-muted leading-relaxed">{c.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
