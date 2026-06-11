// Button-only driver (no DMK session) — presses Speculos buttons over REST while another client
// (the app's /api/sign route) holds the signing session. Usage: node scripts/drive.cjs approve|reject
const SPECULOS_URL = process.env.SPECULOS_URL || "http://127.0.0.1:5000";
const MODE = (process.argv[2] || "approve").toLowerCase();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function screenText() {
  try {
    const r = await fetch(`${SPECULOS_URL}/events?currentscreenonly=true`, { cache: "no-store" });
    const j = await r.json();
    return (j.events || []).map((e) => e.text).join(" | ");
  } catch { return ""; }
}
async function press(which) {
  await fetch(`${SPECULOS_URL}/button/${which}`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "press-and-release" }),
  });
}
(async () => {
  const acceptRe = /accept|approve|sign( |$)|hold to sign|confirm/i;
  const rejectRe = /reject|cancel|don.?t sign|deny/i;
  const wantRe = MODE === "reject" ? rejectRe : acceptRe;
  let last = "";
  for (let i = 0; i < 60; i++) {
    const txt = await screenText();
    if (txt && txt !== last) { process.stderr.write(`screen: ${txt}\n`); last = txt; }
    if (/Review transaction|Amount|To |Sign transaction|Reject/i.test(txt) && wantRe.test(txt)) {
      await press("both");
      process.stderr.write(`validated (${MODE})\n`);
      return;
    }
    await press("right");
    await sleep(280);
  }
})();
