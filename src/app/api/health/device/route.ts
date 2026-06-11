import { speculosReachable } from "@/lib/ledger/bridge";

export const dynamic = "force-dynamic";

export async function GET() {
  const ok = await speculosReachable();
  const speculosUrl = process.env.SPECULOS_URL || "http://127.0.0.1:5000";
  return Response.json({
    mode: ok ? "live" : "demo",
    speculosUrl,
    reachable: ok,
    llm: !!process.env.ANTHROPIC_API_KEY,
  });
}
