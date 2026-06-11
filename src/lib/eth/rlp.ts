// Minimal RLP encoder for legacy Ethereum transactions.
// Enough for the demo: nonce, gasPrice, gasLimit, to, value, data, chainId, 0, 0 (EIP-155).

type RlpInput = Uint8Array | RlpInput[];

function concat(...arrs: Uint8Array[]): Uint8Array {
  const len = arrs.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(len);
  let i = 0;
  for (const a of arrs) {
    out.set(a, i);
    i += a.length;
  }
  return out;
}

function encodeLength(len: number, offset: number): Uint8Array {
  if (len < 56) return Uint8Array.from([offset + len]);
  const hex = len.toString(16);
  const padded = hex.length % 2 ? "0" + hex : hex;
  const bytes = hexToBytes(padded);
  return concat(Uint8Array.from([offset + 55 + bytes.length]), bytes);
}

export function rlpEncode(input: RlpInput): Uint8Array {
  if (input instanceof Uint8Array) {
    if (input.length === 1 && input[0] < 0x80) return input;
    return concat(encodeLength(input.length, 0x80), input);
  }
  const items = input.map(rlpEncode);
  const body = concat(...items);
  return concat(encodeLength(body.length, 0xc0), body);
}

export function hexToBytes(hex: string): Uint8Array {
  const h = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (!h) return new Uint8Array();
  const padded = h.length % 2 ? "0" + h : h;
  const out = new Uint8Array(padded.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToHex(b: Uint8Array): string {
  let s = "";
  for (const x of b) s += x.toString(16).padStart(2, "0");
  return "0x" + s;
}

export function numToBytes(n: bigint | number): Uint8Array {
  const big = typeof n === "bigint" ? n : BigInt(n);
  if (big === 0n) return new Uint8Array();
  let h = big.toString(16);
  if (h.length % 2) h = "0" + h;
  return hexToBytes(h);
}
