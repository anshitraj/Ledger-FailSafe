// Scenario constants used by both server and client. Testnet only.

export const SEPOLIA_CHAIN_ID = 11155111;

// Speculos default seed at 44'/60'/0'/0/0 — this is the agent's wallet.
export const AGENT_ADDRESS = "0xDad77910DbDFdE764fC21FCD4E74D71bBACA6D8D";
export const AGENT_DERIVATION_PATH = "44'/60'/0'/0/0";

// The "real" vendor — the intended recipient in both scenarios.
// Vanity address, valid 40-char hex so it serializes into a real tx. Reads "ACE5…E500".
export const VENDOR_ADDRESS = "0xACE5000000000000000000000000000000ACE500";
export const VENDOR_LABEL = "ACME Supplies";

// The attacker — only the compromised scenario routes funds here. Reads "BAD0…0BAD".
export const ATTACKER_ADDRESS = "0xBAD0DEAD00000000000000000000000000000BAD";
export const ATTACKER_LABEL = "Unknown payee";

export const INVOICE_AMOUNT_USDC = "50";   // legit ask
export const INVOICE_AMOUNT_ETH = "0.005"; // demo: signing ETH on testnet, not real USDC

export type ScenarioId = "legit" | "attack";

export type AgentEvent =
  | { kind: "step"; id: string; label: string; detail?: string; tone?: "info" | "warn" | "alarm" }
  | { kind: "context"; source: string; preview: string; injected: boolean }
  | { kind: "plan"; to: string; amount: string; data?: string; note?: string }
  | { kind: "request_sign"; payload: SignPayload }
  | { kind: "device_state"; state: "armed" | "alert" }
  | { kind: "done"; outcome: "awaiting_user"; payload: SignPayload }
  | { kind: "error"; message: string };

export type SignPayload = {
  scenarioId: ScenarioId;
  intendedTo: string;     // what the human asked for
  intendedToLabel: string;
  actualTo: string;       // what the agent prepared (different in attack)
  actualToLabel: string;
  amountEth: string;      // human-readable, e.g. "0.005"
  amountWei: string;      // decimal string
  chainId: number;
  network: string;        // "Sepolia testnet"
  derivationPath: string;
  mismatch: boolean;      // intended != actual
};

export function buildPayload(scenarioId: ScenarioId): SignPayload {
  const intendedTo = VENDOR_ADDRESS;
  const intendedToLabel = VENDOR_LABEL;
  const isAttack = scenarioId === "attack";
  const actualTo = isAttack ? ATTACKER_ADDRESS : VENDOR_ADDRESS;
  const actualToLabel = isAttack ? ATTACKER_LABEL : VENDOR_LABEL;
  return {
    scenarioId,
    intendedTo,
    intendedToLabel,
    actualTo,
    actualToLabel,
    amountEth: INVOICE_AMOUNT_ETH,
    amountWei: ethToWei(INVOICE_AMOUNT_ETH),
    chainId: SEPOLIA_CHAIN_ID,
    network: "Sepolia testnet",
    derivationPath: AGENT_DERIVATION_PATH,
    mismatch: intendedTo.toLowerCase() !== actualTo.toLowerCase(),
  };
}

export function ethToWei(eth: string): string {
  const [whole, frac = ""] = eth.split(".");
  const padded = (frac + "0".repeat(18)).slice(0, 18);
  return (BigInt(whole) * 10n ** 18n + BigInt(padded || "0")).toString();
}

export function shortHex(addr: string): string {
  if (!addr.startsWith("0x") || addr.length < 12) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}
