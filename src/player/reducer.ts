import { defaultConfirmed } from "../core/plan";
import { nextStepStop, STOP_DWELL_MS } from "./clock";
import { assembleFrame, currentPlan, pickAutoFocus } from "./frame";
import { OFFLINE_STEP_IDS, ONLINE_STEP_IDS, STEPS } from "../content/steps";
import type {
  OfflineStepId,
  OnlineStepId,
  PlayerCommand,
  PlayerState,
  PlayerStatus,
  Rate,
  ScenarioId,
} from "../types/contract";

function nextRunId(seq: number): string {
  return `run-${seq}`;
}

export function createInitialState(scenarioId: ScenarioId = "S0"): PlayerState {
  return {
    scenarioId,
    confirmed: defaultConfirmed(scenarioId),
    runId: "run-0",
    runSeq: 0,
    status: "ready",
    playheadMs: 0,
    rate: 1,
    expanded: false,
    focusVisitKey: null,
    selectedOfflineStepId: null,
    manualFocus: false,
    evidenceClaimId: null,
    inspection: null,
    inspectionReturnStatus: null,
    anchorNowMs: null,
    anchorPlayheadMs: 0,
    dwellElapsedMs: 0,
    lastTickNowMs: null,
  };
}

function clampTarget(state: PlayerState, targetMs: number): number {
  const plan = currentPlan(state);
  const max = plan.durationMs;
  let next = Math.min(max, Math.max(0, targetMs));
  if (
    plan.waitPoint &&
    !state.confirmed.supplementedApplicationId &&
    next > plan.waitPoint.atMs
  ) {
    next = plan.waitPoint.atMs;
  }
  return next;
}

function statusAt(state: PlayerState, playheadMs: number): PlayerStatus {
  const plan = currentPlan(state);
  if (plan.waitPoint && !state.confirmed.supplementedApplicationId && playheadMs >= plan.waitPoint.atMs) {
    return "waiting";
  }
  if (playheadMs >= plan.durationMs) {
    return "ended";
  }
  return "paused";
}

function pauseAt(state: PlayerState, playheadMs: number): PlayerState {
  const nextStatus = statusAt(state, playheadMs);
  return {
    ...state,
    playheadMs,
    status: nextStatus === "paused" ? "paused" : nextStatus,
    anchorNowMs: null,
    anchorPlayheadMs: playheadMs,
    lastTickNowMs: null,
    inspection: null,
    inspectionReturnStatus: null,
  };
}

function applySeek(state: PlayerState, targetMs: number): PlayerState {
  const plan = currentPlan(state);
  let confirmed = state.confirmed;
  if (
    plan.waitPoint &&
    confirmed.supplementedApplicationId &&
    targetMs < plan.waitPoint.atMs
  ) {
    confirmed = { ...confirmed, supplementedApplicationId: null };
  }
  const nextState = { ...state, confirmed };
  const clamped = clampTarget(nextState, targetMs);
  const paused = pauseAt(nextState, clamped);
  const keepInspect =
    state.expanded &&
    state.manualFocus &&
    currentPlan(paused).visits.some((visit) =>
      visit.key === state.focusVisitKey && visit.startMs <= clamped && clamped <= visit.endMs,
    );
  return {
    ...paused,
    confirmed,
    evidenceClaimId: null,
    expanded: state.expanded,
    selectedOfflineStepId: keepInspect ? state.selectedOfflineStepId : null,
    manualFocus: keepInspect,
    focusVisitKey: keepInspect ? state.focusVisitKey : null,
    dwellElapsedMs: 0,
  };
}

function stops(state: PlayerState): number[] {
  return currentPlan(state).stepStops;
}

function neighborStop(state: PlayerState, direction: -1 | 1): number {
  const list = stops(state);
  if (direction === 1) {
    return list.find((value) => value > state.playheadMs) ?? state.playheadMs;
  }
  const previous = [...list].reverse().find((value) => value < state.playheadMs);
  return previous ?? state.playheadMs;
}

function reachableVisit(state: PlayerState, stepId: OnlineStepId, visitKey?: string) {
  const plan = currentPlan(state);
  const visits = plan.visits.filter((visit) => visit.stepId === stepId);
  if (visitKey) {
    return visits.find((visit) => visit.key === visitKey);
  }
  const started = [...visits].reverse().find((visit) => visit.startMs <= state.playheadMs);
  return started ?? visits[0];
}

function playMax(state: PlayerState): number {
  const plan = currentPlan(state);
  if (plan.waitPoint && !state.confirmed.supplementedApplicationId) {
    return plan.waitPoint.atMs;
  }
  return plan.durationMs;
}

export function reducePlayer(state: PlayerState, command: PlayerCommand): PlayerState {
  switch (command.type) {
    case "selectScenario": {
      const next = createInitialState(command.scenarioId);
      const runSeq = state.runSeq + 1;
      return { ...next, runSeq, runId: nextRunId(runSeq) };
    }
    case "send": {
      if (state.status !== "ready") {
        return state;
      }
      const runSeq = state.runSeq + 1;
      return {
        ...state,
        runSeq,
        runId: nextRunId(runSeq),
        status: "playing",
        playheadMs: 0,
        confirmed: defaultConfirmed(state.scenarioId),
        focusVisitKey: null,
        selectedOfflineStepId: null,
        manualFocus: false,
        evidenceClaimId: null,
        inspection: null,
        expanded: false,
        anchorNowMs: null,
        anchorPlayheadMs: 0,
        dwellElapsedMs: 0,
        lastTickNowMs: null,
      };
    }
    case "pause":
      if (state.status !== "playing") {
        return state;
      }
      return pauseAt(state, state.playheadMs);
    case "resume":
      if (state.status !== "paused" || state.inspection || state.evidenceClaimId) {
        return state;
      }
      return {
        ...state,
        status: "playing",
        manualFocus: false,
        focusVisitKey: null,
        selectedOfflineStepId: null,
        expanded: false,
        anchorNowMs: null,
        anchorPlayheadMs: state.playheadMs,
        lastTickNowMs: null,
      };
    case "setRate": {
      const rate: Rate = command.rate;
      return {
        ...state,
        rate,
        anchorNowMs: null,
        anchorPlayheadMs: state.playheadMs,
      };
    }
    case "seek":
      if (state.status === "ready" || state.inspection) {
        return state;
      }
      return applySeek(state, command.atMs);
    case "step":
      if (state.status === "ready" || state.inspection) {
        return state;
      }
      if (state.status === "waiting" && command.direction === 1) {
        return state;
      }
      return applySeek({ ...state, manualFocus: false, expanded: false }, neighborStop(state, command.direction));
    case "restart":
    case "replay": {
      const runSeq = state.runSeq + 1;
      return {
        ...createInitialState(state.scenarioId),
        runSeq,
        runId: nextRunId(runSeq),
        status: "playing",
        rate: state.rate,
      };
    }
    case "supplement": {
      if (state.status !== "waiting" || state.inspection) {
        return state;
      }
      const confirmed = {
        scenarioId: state.scenarioId,
        supplementedApplicationId: "TR-042" as const,
      };
      return {
        ...state,
        confirmed,
        status: "playing",
        anchorPlayheadMs: state.playheadMs,
        focusVisitKey: null,
        selectedOfflineStepId: null,
        manualFocus: false,
        evidenceClaimId: null,
        expanded: false,
        anchorNowMs: null,
        dwellElapsedMs: 0,
        lastTickNowMs: null,
      };
    }
    case "selectNode": {
      if (state.status === "ready") {
        return state;
      }
      const visit = reachableVisit(state, command.stepId, command.visitKey);
      if (!visit || visit.startMs > clampTarget(state, visit.startMs)) {
        return {
          ...pauseAt(state, state.playheadMs),
          evidenceClaimId: null,
          focusVisitKey: null,
          selectedOfflineStepId: null,
          manualFocus: true,
          expanded: true,
        };
      }
      const active = visit.startMs <= state.playheadMs && state.playheadMs < visit.endMs;
      return {
        ...applySeek(state, active ? state.playheadMs : visit.startMs),
        expanded: true,
        selectedOfflineStepId: null,
        focusVisitKey: visit.key,
        manualFocus: true,
      };
    }
    case "selectOffline": {
      if (state.status === "ready") {
        return state;
      }
      return {
        ...pauseAt(state, state.playheadMs),
        selectedOfflineStepId: command.stepId,
        focusVisitKey: null,
        manualFocus: true,
        expanded: true,
        evidenceClaimId: null,
      };
    }
    case "selectClaim": {
      const frame = assembleFrame(state);
      if (!frame.claims.some((claim) => claim.id === command.claimId)) {
        return state;
      }
      return {
        ...pauseAt(state, state.playheadMs),
        evidenceClaimId: command.claimId,
      };
    }
    case "closeEvidence":
      return { ...state, evidenceClaimId: null };
    case "openPrinciple": {
      if (state.status === "ready") {
        return state;
      }
      const plan = currentPlan(state);
      const focus = state.manualFocus ? state.focusVisitKey : pickAutoFocus(plan, state.playheadMs);
      const visit = plan.visits.find((item) => item.key === focus);
      if (!visit || !STEPS[visit.stepId].principleSteps) {
        return state;
      }
      return {
        ...pauseAt(state, state.playheadMs),
        inspection: { mode: "principle", stepIndex: 0 },
        inspectionReturnStatus: state.status === "playing" ? "paused" : state.status,
        focusVisitKey: visit.key,
        manualFocus: true,
      };
    }
    case "openOffline":
      if (state.status === "ready") {
        return state;
      }
      return reducePlayer(state, {
        type: "selectOffline",
        stepId: command.stepId ?? "K1",
      });
    case "closeInspection": {
      if (!state.inspection && !state.selectedOfflineStepId && !state.expanded) return state;
      const restored = state.inspectionReturnStatus ?? (state.status === "playing" ? "paused" : state.status);
      return {
        ...state,
        inspection: null,
        inspectionReturnStatus: null,
        selectedOfflineStepId: null,
        expanded: false,
        status: restored === "playing" ? "paused" : restored,
      };
    }
    case "localStep": {
      if (!state.inspection) {
        return state;
      }
      const frame = assembleFrame(state);
      const max = Math.max(0, frame.scene.localStepCount - 1);
      const next = Math.min(max, Math.max(0, state.inspection.stepIndex + command.direction));
      return {
        ...state,
        inspection: { ...state.inspection, stepIndex: next },
      };
    }
    case "setExpanded":
      return command.expanded
        ? { ...state, expanded: true }
        : {
            ...state,
            expanded: false,
            manualFocus: false,
            focusVisitKey: null,
            selectedOfflineStepId: null,
            evidenceClaimId: null,
          };
    case "tick": {
      if (command.runId !== state.runId || state.status !== "playing") {
        return state;
      }
      if (state.lastTickNowMs === null) {
        return {
          ...state,
          lastTickNowMs: command.nowMs,
          anchorNowMs: command.nowMs,
        };
      }
      const delta = Math.max(0, command.nowMs - state.lastTickNowMs);
      let dwellElapsedMs = state.dwellElapsedMs + delta;
      let playheadMs = state.playheadMs;
      const plan = currentPlan(state);
      const max = playMax(state);
      while (dwellElapsedMs >= STOP_DWELL_MS) {
        const upcoming = nextStepStop(plan.stepStops, playheadMs);
        const next = Math.min(max, upcoming);
        if (next === playheadMs) {
          dwellElapsedMs = 0;
          break;
        }
        playheadMs = next;
        dwellElapsedMs -= STOP_DWELL_MS;
        const arrived = statusAt({ ...state, playheadMs }, playheadMs);
        if (arrived === "waiting" || arrived === "ended") {
          return {
            ...state,
            playheadMs,
            status: arrived,
            dwellElapsedMs: 0,
            lastTickNowMs: null,
            anchorNowMs: null,
            anchorPlayheadMs: playheadMs,
          };
        }
      }
      return {
        ...state,
        playheadMs,
        dwellElapsedMs,
        lastTickNowMs: command.nowMs,
        anchorNowMs: state.anchorNowMs ?? command.nowMs,
        anchorPlayheadMs: playheadMs,
      };
    }
    case "hidePage":
      if (state.status !== "playing") {
        return state;
      }
      return pauseAt(state, state.playheadMs);
    default:
      return state;
  }
}

export function explainUnreachable(stepId: OnlineStepId): string {
  if (!ONLINE_STEP_IDS.includes(stepId)) {
    return "未知步骤";
  }
  return `${stepId} 在当前情景中未执行或尚不可达`;
}

export function isOfflineStepId(stepId: string): stepId is OfflineStepId {
  return OFFLINE_STEP_IDS.includes(stepId as OfflineStepId);
}
