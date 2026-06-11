import { pickRunner } from "@/lib/agent";
import type { ScenarioId, AgentEvent } from "@/lib/scenarios";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { scenarioId } = (await request.json()) as { scenarioId: ScenarioId };
  if (scenarioId !== "legit" && scenarioId !== "attack") {
    return new Response("bad scenarioId", { status: 400 });
  }

  const encoder = new TextEncoder();
  const { runner, mode } = pickRunner();

  const stream = new ReadableStream({
    async start(controller) {
      const ac = new AbortController();
      const send = (event: AgentEvent | { kind: "mode"; mode: string }) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };

      const close = () => {
        try {
          controller.close();
        } catch {}
      };

      request.signal.addEventListener("abort", () => {
        ac.abort();
        close();
      });

      try {
        send({ kind: "mode", mode });
        await runner({ scenarioId, signal: ac.signal }, send);
      } catch (err) {
        send({ kind: "error", message: (err as Error)?.message || "agent failed" });
        // If the real-LLM path failed mid-flight, fall back to scripted so the demo still completes.
        try {
          const { scriptedRunner } = await import("@/lib/agent/scripted");
          await scriptedRunner({ scenarioId, signal: ac.signal }, send);
        } catch {}
      } finally {
        close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
