import { assembleFrame } from "../src/player/frame";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import type { PlayerState, ScenarioId } from "../src/types/contract";

export function started(scenarioId: ScenarioId): PlayerState {
  return reducePlayer(createInitialState(scenarioId), { type: "send" });
}

export function at(scenarioId: ScenarioId, ms: number): PlayerState {
  let state = started(scenarioId);
  state = reducePlayer(state, { type: "pause" });
  return reducePlayer(state, { type: "seek", atMs: ms });
}

export function frameAt(scenarioId: ScenarioId, ms: number) {
  return assembleFrame(at(scenarioId, ms));
}

export function factIds(scenarioId: ScenarioId, ms: number): string[] {
  return frameAt(scenarioId, ms).facts.map((fact) => fact.id).sort();
}
