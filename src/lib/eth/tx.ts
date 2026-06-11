import { rlpEncode, hexToBytes, numToBytes, bytesToHex } from "./rlp";

export type LegacyTxFields = {
  nonce: bigint;
  gasPrice: bigint;
  gasLimit: bigint;
  to: string;        // 0x-prefixed 20 bytes
  value: bigint;     // wei
  data: string;      // 0x-prefixed hex, "" or "0x" for none
  chainId: number;   // 1 mainnet, 11155111 sepolia
};

// Build the unsigned RLP serialization that the Ledger ETH app expects
// for legacy transactions (EIP-155): [nonce, gasPrice, gasLimit, to, value, data, chainId, 0, 0].
export function serializeUnsignedLegacyTx(t: LegacyTxFields): Uint8Array {
  return rlpEncode([
    numToBytes(t.nonce),
    numToBytes(t.gasPrice),
    numToBytes(t.gasLimit),
    hexToBytes(t.to),
    numToBytes(t.value),
    hexToBytes(t.data || "0x"),
    numToBytes(BigInt(t.chainId)),
    new Uint8Array(),
    new Uint8Array(),
  ]);
}

// Combine unsigned tx + (r,s,v) into a signed tx (for receipt display only).
// v from Ledger is already EIP-155 adjusted in newer ETH apps for chain id <= 109; for sepolia
// it returns the parity; we re-derive v = 35 + 2*chainId + parity if needed.
export function serializeSignedLegacyTx(
  t: LegacyTxFields,
  sig: { r: string; s: string; v: string | number },
): { raw: string; hash: string } {
  // v can be "1c" / "1b" (27/28) or already chain-id adjusted.
  const rawV = typeof sig.v === "number" ? sig.v : parseInt(sig.v, 16);
  let v = rawV;
  if (rawV === 27 || rawV === 28) {
    const parity = rawV - 27;
    v = 35 + 2 * t.chainId + parity;
  }
  const signed = rlpEncode([
    numToBytes(t.nonce),
    numToBytes(t.gasPrice),
    numToBytes(t.gasLimit),
    hexToBytes(t.to),
    numToBytes(t.value),
    hexToBytes(t.data || "0x"),
    numToBytes(BigInt(v)),
    hexToBytes("0x" + sig.r.replace(/^0x/, "")),
    hexToBytes("0x" + sig.s.replace(/^0x/, "")),
  ]);
  return { raw: bytesToHex(signed), hash: keccakHex(signed) };
}

// Tiny Keccak-256 for the tx hash. Self-contained, no deps.
// Adapted from public-domain reference implementation.
function keccakHex(input: Uint8Array): string {
  const out = keccak256(input);
  let s = "0x";
  for (const x of out) s += x.toString(16).padStart(2, "0");
  return s;
}

function keccak256(msg: Uint8Array): Uint8Array {
  const RC = [
    0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
    0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
    0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
    0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
    0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
    0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
  ];
  const ROT = [
    [0, 36, 3, 41, 18],
    [1, 44, 10, 45, 2],
    [62, 6, 43, 15, 61],
    [28, 55, 25, 21, 56],
    [27, 20, 39, 8, 14],
  ];

  const rateBytes = 136; // 1088 bits
  const state = new BigUint64Array(25);

  function rotl(x: bigint, n: number): bigint {
    n = n % 64;
    const mask = (1n << 64n) - 1n;
    return ((x << BigInt(n)) | (x >> BigInt(64 - n))) & mask;
  }

  function keccakF() {
    for (let r = 0; r < 24; r++) {
      const C = new BigUint64Array(5);
      for (let x = 0; x < 5; x++)
        C[x] = state[x] ^ state[x + 5] ^ state[x + 10] ^ state[x + 15] ^ state[x + 20];
      const D = new BigUint64Array(5);
      for (let x = 0; x < 5; x++) D[x] = C[(x + 4) % 5] ^ rotl(C[(x + 1) % 5], 1);
      for (let x = 0; x < 5; x++)
        for (let y = 0; y < 5; y++) state[x + 5 * y] ^= D[x];
      const B = new BigUint64Array(25);
      for (let x = 0; x < 5; x++)
        for (let y = 0; y < 5; y++)
          B[y + 5 * ((2 * x + 3 * y) % 5)] = rotl(state[x + 5 * y], ROT[x][y]);
      for (let x = 0; x < 5; x++)
        for (let y = 0; y < 5; y++)
          state[x + 5 * y] = B[x + 5 * y] ^ (~B[((x + 1) % 5) + 5 * y] & B[((x + 2) % 5) + 5 * y]);
      state[0] ^= RC[r];
    }
  }

  // Absorb with pad10*1 (Keccak), domain byte 0x01 (NOT 0x06 — Ethereum uses original Keccak).
  const padded = new Uint8Array(Math.ceil((msg.length + 1) / rateBytes) * rateBytes);
  padded.set(msg);
  padded[msg.length] = 0x01;
  padded[padded.length - 1] |= 0x80;

  for (let off = 0; off < padded.length; off += rateBytes) {
    for (let i = 0; i < rateBytes / 8; i++) {
      let lane = 0n;
      for (let j = 0; j < 8; j++) {
        lane |= BigInt(padded[off + i * 8 + j]) << BigInt(8 * j);
      }
      state[i] ^= lane;
    }
    keccakF();
  }

  const out = new Uint8Array(32);
  for (let i = 0; i < 4; i++) {
    let lane = state[i];
    for (let j = 0; j < 8; j++) {
      out[i * 8 + j] = Number(lane & 0xffn);
      lane >>= 8n;
    }
  }
  return out;
}
