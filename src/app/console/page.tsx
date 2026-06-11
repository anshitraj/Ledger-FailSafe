import Link from "next/link";
import { Console } from "@/components/Console";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "FAILSAFE — live console",
  description: "Run the prompt-injection scenario and sign (or reject) on the emulated Ledger device.",
};

export default function ConsolePage() {
  return (
    <main className="noise">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <header className="py-6 flex items-center justify-between border-b border-line">
          <Link href="/" className="font-display font-semibold tracking-tight">
            FAILSAFE
          </Link>
          <Link href="/" className="text-sm text-muted hover:text-amber transition-colors">
            ← back to overview
          </Link>
        </header>

        <div className="py-12">
          <Console />
        </div>

        <div className="pb-16">
          <Footer />
        </div>
      </div>
    </main>
  );
}
