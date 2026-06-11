// Real signing bridge. Builds an unsigned legacy Sepolia tx, hands it to the Ledger via
// Speculos, and returns r/s/v plus the assembled signed tx for display. Never fabricates.
//
// On the Speculos UI the user must press the right button to approve or reject — the
// signing observable resolves with either output or a rejection error.

import { signLegacyTransaction, isDeviceRejection, describeError, speculosReachable } from "@/lib/ledger/bridge";
import { serializeUnsignedLegacyTx, serializeSignedLegacyTx } from "@/lib/eth/tx";
import { AGENT_DERIVATION_PATH, SEPOLIA_CHAIN_ID, type SignPayload } from "@/lib/scenarios";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request) {
  const payload = (await request.json()) as SignPayload;

  if (!(await speculosReachable())) {
    return Response.json(
      {
        ok: false,
        kind: "no-device",
        message:
          "Speculos is not reachable. Start it (see README) before signing — we will not fake a hardware confirmation.",
      },
      { status: 503 },
    );
  }

  const tx = {
    nonce: 0n,
    gasPrice: 1_000_000_000n, // 1 gwei
    gasLimit: 21_000n,
    to: payload.actualTo,
    value: BigInt(payload.amountWei),
    data: "0x",
    chainId: SEPOLIA_CHAIN_ID,
  };

  const unsignedRlp = serializeUnsignedLegacyTx(tx);

  try {
    const sig = await signLegacyTransaction(AGENT_DERIVATION_PATH, unsignedRlp);
    const { raw, hash } = serializeSignedLegacyTx(tx, sig);
    return Response.json({
      ok: true,
      kind: "signed",
      signature: sig,
      rawTx: raw,
      txHash: hash,
      payload,
    });
  } catch (err) {
    if (isDeviceRejection(err)) {
      return Response.json({
        ok: false,
        kind: "rejected",
        message: "Rejected on device. Funds safe.",
        payload,
      });
    }
    return Response.json(
      {
        ok: false,
        kind: "error",
        message: describeError(err),
        payload,
      },
      { status: 500 },
    );
  }
}
