"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  mode: "demo" | "live";
  state: "idle" | "armed" | "alert";
  /**
   * In DEMO mode (no Speculos), we render a fallback screen instead of a poll. Pass the
   * lines to show on the simulated screen.
   */
  fallbackLines?: string[];
};

async function press(which: "left" | "right" | "both") {
  try {
    await fetch(`/api/device/button/${which}`, { method: "POST" });
  } catch {}
}

export function DeviceFrame({ mode, state, fallbackLines }: Props) {
  const [tick, setTick] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (mode !== "live") return;
    const id = setInterval(() => setTick((t) => t + 1), 450);
    return () => clearInterval(id);
  }, [mode]);

  const accent =
    state === "alert" ? "var(--red)" : state === "armed" ? "var(--amber)" : "var(--muted)";

  return (
    <div className="w-full max-w-[420px] mx-auto select-none">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-muted mb-3">
        <span>trusted display</span>
        <span className="flex items-center gap-2">
          <span
            className="size-1.5 rounded-full"
            style={{ background: accent, boxShadow: `0 0 8px ${accent}` }}
          />
          {mode === "live" ? "Speculos · Nano S+" : "Demo render"}
        </span>
      </div>

      <div
        className={`relative rounded-[28px] p-4 ${state === "alert" ? "device-alert" : ""}`}
        style={{
          background:
            "linear-gradient(180deg, #21262E 0%, #161A20 60%, #0F1217 100%)",
          border: `1px solid ${accent}`,
          boxShadow:
            state === "alert"
              ? "0 0 0 1px rgba(255,92,92,.35), 0 20px 60px -20px rgba(255,92,92,.35), inset 0 1px 0 rgba(255,255,255,.05)"
              : "0 20px 60px -28px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.05)",
        }}
      >
        <div className="absolute top-3 left-1/2 -translate-x-1/2 h-1 w-12 rounded-full bg-[rgba(255,255,255,0.06)]" />
        <div
          className="rounded-md overflow-hidden mt-4 mx-auto"
          style={{
            width: 280,
            height: 64 * 2.2,
            background: "#000",
            boxShadow:
              "inset 0 0 0 1px rgba(255,255,255,.06), inset 0 0 24px rgba(0,0,0,.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {mode === "live" ? (
            <img
              ref={imgRef}
              src={`/api/device/screen?t=${tick}`}
              alt="Speculos screen"
              width={256}
              height={128}
              style={{
                width: 256,
                height: 128,
                imageRendering: "pixelated",
                filter: "drop-shadow(0 0 6px rgba(91,224,208,.18))",
              }}
              onError={() => {}}
            />
          ) : (
            <div
              className="font-mono text-center"
              style={{
                width: 256,
                height: 128,
                color: "var(--amber-bright)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 2,
                fontSize: 11,
                letterSpacing: "0.04em",
              }}
            >
              {(fallbackLines ?? ["No device connected", "Start Speculos to sign"]).map(
                (l, i) => (
                  <div key={i}>{l}</div>
                ),
              )}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => press("left")}
            disabled={mode !== "live"}
            className="text-[10px] uppercase tracking-[0.18em] text-muted hover:text-text disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label="Press left button on device"
          >
            ◂ left
          </button>
          <button
            type="button"
            onClick={() => press("both")}
            disabled={mode !== "live"}
            className="text-[10px] uppercase tracking-[0.18em] text-muted hover:text-text disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label="Press both buttons on device"
          >
            ◂ both ▸
          </button>
          <button
            type="button"
            onClick={() => press("right")}
            disabled={mode !== "live"}
            className="text-[10px] uppercase tracking-[0.18em] text-muted hover:text-text disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label="Press right button on device"
          >
            right ▸
          </button>
        </div>
      </div>

      {mode === "live" ? (
        <p className="mt-3 text-[11px] text-muted text-center">
          Press <span className="text-text">right</span> to advance through the screens,
          <span className="text-text"> both</span> to approve or reject.
        </p>
      ) : (
        <p className="mt-3 text-[11px] text-muted text-center">
          DEMO mode — agent + UI work. Signing needs Speculos (see runbook).
        </p>
      )}
    </div>
  );
}
