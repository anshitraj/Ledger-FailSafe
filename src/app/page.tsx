import { Hero } from "@/components/Hero";
import { Trifecta } from "@/components/Trifecta";
import { Console } from "@/components/Console";
import { StackCards } from "@/components/StackCards";
import { Proof } from "@/components/Proof";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <main className="noise">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="py-16 sm:py-24">
          <Hero />
        </div>

        <div className="py-12 sm:py-16 border-t border-line">
          <Trifecta />
        </div>

        <div id="console" className="py-12 sm:py-16 border-t border-line scroll-mt-6">
          <Console />
        </div>

        <div className="py-12 sm:py-16 border-t border-line">
          <StackCards />
        </div>

        <div className="py-12 sm:py-16 border-t border-line">
          <Proof />
        </div>

        <div className="pb-16">
          <Footer />
        </div>
      </div>
    </main>
  );
}
