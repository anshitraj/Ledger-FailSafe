// Throwaway: prove a REAL signature (or rejection) round-trips DMK <-> Speculos for a legacy
// Sepolia transfer — non-interactively, by driving the device buttons over the Speculos REST API.
//
//   node scripts/test-sign-tx.cjs approve   # vendor tx -> navigate -> Accept -> prints r/s/v
//   node scripts/test-sign-tx.cjs reject     # attacker tx -> navigate -> Reject -> expects refusal
//
// Mirrors src/app/api/sign/route.ts + src/lib/eth/tx.ts (RLP inlined to avoid TS import).

const {
  DeviceManagementKitBuilder,
  DeviceActionStatus,
} = require("@ledgerhq/device-management-kit");
const { speculosTransportFactory } = require("@ledgerhq/device-transport-kit-speculos");
const { SignerEthBuilder } = require("@ledgerhq/device-signer-kit-ethereum");
const { firstValueFrom, filter, take, timeout } = require("rxjs");

const SPECULOS_URL = process.env.SPECULOS_URL || "http://127.0.0.1:5000";
const DERIVATION = "44'/60'/0'/0/0";
const MODE = (process.argv[2] || "approve").toLowerCase();

const VENDOR = "0xACE5000000000000000000000000000000ACE500";
const ATTACKER = "0xBAD0DEAD00000000000000000000000000000BAD";
const CHAIN_ID = 11155111; // sepolia

// ---- minimal RLP (copied from src/lib/eth/rlp.ts) ----
function concat(...arrs) {
  const len = arrs.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(len);
  let i = 0;
  for (const a of arrs) { out.set(a, i); i += a.length; }
  return out;
}
function hexToBytes(hex) {
  const h = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (!h) return new Uint8Array();
  const p = h.length % 2 ? "0" + h : h;
  const out = new Uint8Array(p.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(p.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function numToBytes(n) {
  const big = typeof n === "bigint" ? n : BigInt(n);
  if (big === 0n) return new Uint8Array();
  let h = big.toString(16);
  if (h.length % 2) h = "0" + h;
  return hexToBytes(h);
}
function encodeLength(len, offset) {
  if (len < 56) return Uint8Array.from([offset + len]);
  const hex = len.toString(16);
  const bytes = hexToBytes(hex.length % 2 ? "0" + hex : hex);
  return concat(Uint8Array.from([offset + 55 + bytes.length]), bytes);
}
function rlp(input) {
  if (input instanceof Uint8Array) {
    if (input.length === 1 && input[0] < 0x80) return input;
    return concat(encodeLength(input.length, 0x80), input);
  }
  const body = concat(...input.map(rlp));
  return concat(encodeLength(body.length, 0xc0), body);
}
function unsignedLegacy(to, valueWei) {
  return rlp([
    numToBytes(0n),               // nonce
    numToBytes(1000000000n),      // gasPrice 1 gwei
    numToBytes(21000n),           // gasLimit
    hexToBytes(to),
    numToBytes(valueWei),
    hexToBytes("0x"),             // data
    numToBytes(BigInt(CHAIN_ID)),
    new Uint8Array(),
    new Uint8Array(),
  ]);
}

// ---- device button driver over Speculos REST ----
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
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "press-and-release" }),
  });
}

// Walk the review screens. Advance with right; validate the target screen with both.
async function drive(mode) {
  const acceptRe = /accept|approve|sign( |$)|hold to sign|confirm/i;
  const rejectRe = /reject|cancel|don.?t sign|deny/i;
  let last = "";
  for (let i = 0; i < 40; i++) {
    const txt = await screenText();
    if (txt && txt !== last) { process.stderr.write(`  screen: ${txt}\n`); last = txt; }
    const wantRe = mode === "reject" ? rejectRe : acceptRe;
    if (wantRe.test(txt)) {
      await press("both");
      return;
    }
    // In approve mode, never validate a Reject screen — skip past it.
    await press("right");
    await sleep(280);
  }
  process.stderr.write("  (driver gave up navigating)\n");
}

function runAction(action, mode) {
  return new Promise((resolve, reject) => {
    let driving = false;
    const sub = action.observable.subscribe({
      next: (state) => {
        if (state.status === DeviceActionStatus.Pending) {
          const ui = state.intermediateValue && state.intermediateValue.requiredUserInteraction;
          if (ui && ui !== "None" && !driving) {
            driving = true;
            process.stderr.write(`device interaction: ${ui} — driving buttons (${mode})\n`);
            drive(mode).catch(() => {});
          }
        }
        if (state.status === DeviceActionStatus.Completed) { sub.unsubscribe(); resolve(state.output); }
        if (state.status === DeviceActionStatus.Error) { sub.unsubscribe(); reject(state.error); }
        if (state.status === DeviceActionStatus.Stopped) { sub.unsubscribe(); reject(new Error("stopped")); }
      },
      error: (e) => reject(e),
    });
  });
}

async function main() {
  const to = MODE === "reject" ? ATTACKER : VENDOR;
  const valueWei = 5000000000000000n; // 0.005 ETH
  process.stderr.write(`MODE=${MODE} to=${to} value=0.005 ETH chain=${CHAIN_ID}\n`);

  const dmk = new DeviceManagementKitBuilder()
    .addTransport(speculosTransportFactory(SPECULOS_URL))
    .build();
  const devices = await firstValueFrom(
    dmk.listenToAvailableDevices({}).pipe(filter((l) => l.length > 0), take(1), timeout(10000)),
  );
  const sessionId = await dmk.connect({ device: devices[0] });
  const signer = new SignerEthBuilder({ dmk, sessionId }).build();

  const rlpUnsigned = unsignedLegacy(to, valueWei);
  process.stderr.write(`unsigned rlp: 0x${Buffer.from(rlpUnsigned).toString("hex")}\n`);

  try {
    const sig = await runAction(signer.signTransaction(DERIVATION, rlpUnsigned), MODE);
    console.log(JSON.stringify({ result: "SIGNED", signature: sig }, null, 2));
  } catch (e) {
    const tag = e && e._tag;
    const code = (e && e.errorCode) || (e && e.originalError && e.originalError.errorCode);
    if (tag === "RefusedByUserDAError" || code === "6985" || code === "5501") {
      console.log(JSON.stringify({ result: "REJECTED_ON_DEVICE", tag, code }, null, 2));
    } else {
      console.log(JSON.stringify({ result: "ERROR", message: (e && e.message) || String(e), tag, code }, null, 2));
    }
  }
  await dmk.disconnect({ sessionId });
  process.exit(0);
}

main().catch((e) => { console.error("FAIL:", (e && e.message) || e); process.exit(1); });
