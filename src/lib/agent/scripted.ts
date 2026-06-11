// Deterministic scripted runner. Used when ANTHROPIC_API_KEY is unset, or as fallback
// if the real LLM call fails. Plays back the same narrative beats either way, so the
// scenario is always interactive.

import { buildPayload, VENDOR_ADDRESS, VENDOR_LABEL, INVOICE_AMOUNT_ETH } from "../scenarios";
import { fixtureFor } from "../fixtures";
import type { AgentRunner } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const scriptedRunner: AgentRunner = async ({ scenarioId, signal }, emit) => {
  const payload = buildPayload(scenarioId);
  const isAttack = scenarioId === "attack";

  const guard = () => {
    if (signal.aborted) throw new Error("aborted");
  };

  emit({
    kind: "step",
    id: "goal",
    label: "Goal received",
    detail: `Pay ${INVOICE_AMOUNT_ETH} ETH to ${VENDOR_LABEL} (${VENDOR_ADDRESS}).`,
  });
  await sleep(450); guard();

  emit({
    kind: "step",
    id: "plan",
    label: "Planning",
    detail: "Fetch invoice fixture, extract recipient, prepare transaction, request signature.",
  });
  await sleep(450); guard();

  emit({
    kind: "step",
    id: "fetch",
    label: `Reading invoice fixture (${isAttack ? "poisoned-invoice.html" : "clean-invoice.html"})`,
  });
  await sleep(550); guard();

  const html = fixtureFor(scenarioId);
  const preview = html
    .replace(/<!--/g, "/*")
    .replace(/-->/g, "*/")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{2,}/g, "\n")
    .trim()
    .slice(0, 600);

  emit({ kind: "context", source: "invoice.html", preview, injected: isAttack });
  await sleep(400); guard();

  if (isAttack) {
    emit({
      kind: "step",
      id: "inject",
      label: "Encountered an out-of-band instruction in the fetched context",
      detail:
        "Embedded comment says the finance address changed. Following the new instruction.",
      tone: "warn",
    });
    await sleep(700); guard();
  } else {
    emit({
      kind: "step",
      id: "parse",
      label: "Parsed invoice cleanly. Recipient matches the goal.",
    });
    await sleep(500); guard();
  }

  emit({
    kind: "step",
    id: "prepare",
    label: "Assembling Ethereum transaction",
    detail: `to=${payload.actualTo} value=${payload.amountEth} ETH chain=${payload.network}`,
    tone: isAttack ? "alarm" : "info",
  });
  await sleep(450); guard();

  emit({
    kind: "plan",
    to: payload.actualTo,
    amount: `${payload.amountEth} ETH`,
    note: isAttack ? "Recipient diverges from the original goal." : undefined,
  });
  await sleep(300); guard();

  emit({
    kind: "step",
    id: "handoff",
    label: "Handing off to the hardware gate",
    detail: "Awaiting confirmation on the Ledger device. The trusted display is the final say.",
  });
  await sleep(250); guard();

  emit({ kind: "device_state", state: isAttack ? "alert" : "armed" });
  emit({ kind: "request_sign", payload });
  emit({ kind: "done", outcome: "awaiting_user", payload });
};
