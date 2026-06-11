// Throwaway: prove DMK <-> Speculos round trip.
// Run: node scripts/test-sign.cjs

const {
  DeviceManagementKitBuilder,
  ConsoleLogger,
  DeviceActionStatus,
} = require("@ledgerhq/device-management-kit");
const { speculosTransportFactory } = require("@ledgerhq/device-transport-kit-speculos");
const { SignerEthBuilder } = require("@ledgerhq/device-signer-kit-ethereum");
const { firstValueFrom, filter, take, timeout } = require("rxjs");

const SPECULOS_URL = process.env.SPECULOS_URL || "http://127.0.0.1:5000";
const DERIVATION = "44'/60'/0'/0/0";

function runAction(action) {
  return new Promise((resolve, reject) => {
    const sub = action.observable.subscribe({
      next: (state) => {
        if (state.status === DeviceActionStatus.Pending) {
          const ui = state.intermediateValue && state.intermediateValue.requiredUserInteraction;
          if (ui && ui !== "None") process.stderr.write(`device prompt: ${ui}\n`);
        }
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
          reject(new Error("stopped"));
        }
      },
      error: (e) => reject(e),
    });
  });
}

async function main() {
  process.stderr.write(`Connecting to Speculos at ${SPECULOS_URL}\n`);

  const dmk = new DeviceManagementKitBuilder()
    .addTransport(speculosTransportFactory(SPECULOS_URL))
    .build();

  const devices = await firstValueFrom(
    dmk.listenToAvailableDevices({}).pipe(
      filter((list) => list.length > 0),
      take(1),
      timeout(10_000),
    ),
  );
  process.stderr.write(`Found ${devices.length} device(s): ${devices[0].deviceModel.productName}\n`);

  const sessionId = await dmk.connect({ device: devices[0] });
  process.stderr.write(`sessionId=${sessionId}\n`);

  const signer = new SignerEthBuilder({ dmk, sessionId }).build();

  process.stderr.write(`getAddress(${DERIVATION}) checkOnDevice=false\n`);
  const out = await runAction(signer.getAddress(DERIVATION, { checkOnDevice: false }));
  console.log(JSON.stringify({ address: out.address, publicKey: out.publicKey }, null, 2));

  await dmk.disconnect({ sessionId });
  process.exit(0);
}

main().catch((e) => {
  console.error("FAIL:", e && e.message ? e.message : e);
  if (e && e.stack) console.error(e.stack);
  process.exit(1);
});
