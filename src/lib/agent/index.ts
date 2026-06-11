import { scriptedRunner } from "./scripted";
import { makeAnthropicRunner } from "./anthropic";
import type { AgentRunner } from "./types";

export function pickRunner(): { runner: AgentRunner; mode: "live-llm" | "scripted" } {
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      return { runner: makeAnthropicRunner(), mode: "live-llm" };
    } catch {
      // fall through
    }
  }
  return { runner: scriptedRunner, mode: "scripted" };
}

export type { AgentRunner } from "./types";
