// Proxy Speculos button presses. Lets the FAILSAFE console drive the device without a tab switch.

export const dynamic = "force-dynamic";

const SPECULOS_URL = process.env.SPECULOS_URL || "http://127.0.0.1:5000";

const ALLOWED = new Set(["left", "right", "both"]);

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ which: string }> },
) {
  const { which } = await params;
  if (!ALLOWED.has(which)) return new Response("bad button", { status: 400 });

  try {
    const r = await fetch(`${SPECULOS_URL}/button/${which}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "press-and-release" }),
      signal: AbortSignal.timeout(1500),
    });
    if (!r.ok) return new Response("speculos error", { status: 502 });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, message: "no-device" }, { status: 503 });
  }
}
