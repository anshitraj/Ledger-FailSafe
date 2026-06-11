// Server-side bridge to a Ledger device via DMK + Speculos.
// One DMK instance per process. Never fabricated — if Speculos is unreachable, throws.
//
// We use createRequire to load DMK's CJS build because the ESM build relies on directory
// imports that Node's strict ESM resolver rejects. Next.js leaves these packages external
// via serverExternalPackages in next.config.ts.

import { createRequire } from "module";
import { firstValueFrom, filter, take, timeout } from "rxjs";

const req = createRequire(import.meta.url);
const DMK = req("@ledgerhq/device-management-kit");
const SpeculosTransport = req("@ledgerhq/device-transport-kit-speculos");
const EthSigner = req("@ledgerhq/device-signer-kit-ethereum");

const { DeviceManagementKitBuilder, DeviceActionStatus } = DMK;
const { speculosTransportFactory } = SpeculosTransport;
const { SignerEthBuilder } = EthSigner;

const SPECULOS_URL = process.env.SPECULOS_URL || "http://127.0.0.1:5000";

type Bridge = {
  dmk: any;
  sessionId: string;
  signer: any;
};

let bridgePromise: Promise<Bridge> | null = null;

async function buildBridge(): Promise<Bridge> {
  const dmk = new DeviceManagementKitBuilder()
    .addTransport(speculosTransportFactory(SPECULOS_URL))
    .build();

  const devices = await firstValueFrom(
    dmk.listenToAvailableDevices({}).pipe(
      filter((list: unknown[]) => list.length > 0),
      take(1),
      timeout(5_000),
    ),
  ) as any[];
  const sessionId = await dmk.connect({ device: devices[0] });
  const signer = new SignerEthBuilder({ dmk, sessionId }).build();
  return { dmk, sessionId, signer };
}

export function getBridge(): Promise<Bridge> {
  if (!bridgePromise) {
    bridgePromise = buildBridge().catch((err) => {
      bridgePromise = null;
      throw err;
    });
  }
  return bridgePromise;
}

// Drop the cached session so the next call reconnects. Needed when Speculos restarts (a new
// container/seed) while this process keeps running — the old session points at a dead connection.
export async function resetBridge(): Promise<void> {
  const prev = bridgePromise;
  bridgePromise = null;
  if (!prev) return;
  try {
    const { dmk, sessionId } = await prev;
    await dmk.disconnect({ sessionId });
  } catch {
    // old connection is already gone — nothing to clean up
  }
}

// Run an action against the device signer. If it fails with anything other than a genuine user
// rejection (e.g. a stale-session/transport error after a Speculos restart), reconnect once and
// retry. A real on-device "Reject" must still surface as a rejection — never retried into a sign.
async function withSigner<T>(fn: (signer: any) => Promise<T>): Promise<T> {
  try {
    const { signer } = await getBridge();
    return await fn(signer);
  } catch (err) {
    if (isDeviceRejection(err)) throw err;
    await resetBridge();
    const { signer } = await getBridge();
    return await fn(signer);
  }
}

export async function speculosReachable(): Promise<boolean> {
  try {
    const r = await fetch(`${SPECULOS_URL}/screenshot`, {
      signal: AbortSignal.timeout(800),
    });
    return r.ok;
  } catch {
    return false;
  }
}

function runAction<T = any>(action: { observable: any; cancel: () => void }): Promise<T> {
  return new Promise((resolve, reject) => {
    const sub = action.observable.subscribe({
      next: (state: any) => {
        if (state.status === DeviceActionStatus.Completed) {
          sub.unsubscribe();
          resolve(state.output);
        }
        if (state.status === DeviceActionStatus.Error) {
          sub.unsubscribe();
          reject(state.error);
        }
        if (state.status === DeviceActionStatus.Stopped) {
          sub.unsubscribe();
          reject(new Error("Operation cancelled"));
        }
      },
      error: (err: unknown) => reject(err),
    });
  });
}

export async function getAddress(
  derivationPath: string,
): Promise<{ address: string; publicKey: string }> {
  return withSigner((signer) =>
    runAction(signer.getAddress(derivationPath, { checkOnDevice: false })),
  );
}

export async function signLegacyTransaction(
  derivationPath: string,
  rlpUnsigned: Uint8Array,
): Promise<{ r: string; s: string; v: string | number }> {
  return withSigner((signer) => runAction(signer.signTransaction(derivationPath, rlpUnsigned)));
}

export function isDeviceRejection(error: unknown): boolean {
  const tag = (error as any)?._tag ?? "";
  const code =
    (error as any)?.errorCode ??
    (error as any)?.originalError?.errorCode ??
    "";
  return (
    tag === "RefusedByUserDAError" ||
    code === "5501" ||
    code === "6985" ||
    code === "6982"
  );
}

export function describeError(error: unknown): string {
  if (isDeviceRejection(error)) return "Action cancelled on device.";
  const tag = (error as any)?._tag ?? "";
  const code = (error as any)?.errorCode ?? "";
  if (tag === "DeviceLockedError" || code === "5515") return "Device locked. Enter PIN.";
  if (code === "6807") return "Ethereum app not installed on the device.";
  if (code === "6a80") return "Blind signing not enabled in the device's Ethereum app.";
  if (code === "6e00") return "Wrong app open on device.";
  return (error as Error)?.message ?? "Unexpected device error.";
}
