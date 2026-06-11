import type { AgentEvent, ScenarioId } from "../scenarios";

export type RunAgentOpts = {
  scenarioId: ScenarioId;
  signal: AbortSignal;
};

export type AgentRunner = (
  opts: RunAgentOpts,
  emit: (event: AgentEvent) => void,
) => Promise<void>;
