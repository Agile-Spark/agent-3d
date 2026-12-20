import { defaultConfirmed } from "../core/plan";
import { settlePlayhead } from "./clock";
import { assembleFrame, currentPlan, pickAutoFocus } from "./frame";
import { OFFLINE_STEP_IDS, ONLINE_STEP_IDS, STEPS } from "../content/steps";
import type {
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
    manualFocus: false,
    evidenceClaimId: null,
    inspection: null,
    inspectionReturnStatus: null,
    anchorNowMs: null,
    anchorPlayheadMs: 0,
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
    manualFocus: keepInspect,
    focusVisitKey: keepInspect ? state.focusVisitKey : null,
  };
}

function stops(state: PlayerState): number[] {
  const plan = currentPlan(state);
  return state.expanded ? plan.stepStops : plan.stageStops;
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
        manualFocus: false,
        evidenceClaimId: null,
        inspection: null,
        anchorNowMs: null,
        anchorPlayheadMs: 0,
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
        anchorNowMs: null,
        anchorPlayheadMs: state.playheadMs,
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
      return applySeek({ ...state, manualFocus: false }, neighborStop(state, command.direction));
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
        manualFocus: false,
        evidenceClaimId: null,
        anchorNowMs: null,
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
          manualFocus: true,
        };
      }
      const active = visit.startMs <= state.playheadMs && state.playheadMs < visit.endMs;
      return {
        ...applySeek(state, active ? state.playheadMs : visit.startMs),
        expanded: true,
        focusVisitKey: visit.key,
        manualFocus: true,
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
      return {
        ...pauseAt(state, state.playheadMs),
        inspection: { mode: "offline", stepIndex: OFFLINE_STEP_IDS.indexOf(command.stepId ?? "K1") },
        evidenceClaimId: null,
        inspectionReturnStatus: state.status === "playing" ? "paused" : state.status,
      };
    case "closeInspection": {
      if (!state.inspection) return state;
      const restored = state.inspectionReturnStatus ?? "paused";
      return {
        ...state,
        inspection: null,
        inspectionReturnStatus: null,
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
        : { ...state, expanded: false, manualFocus: false, focusVisitKey: null, evidenceClaimId: null };
    case "tick": {
      if (command.runId !== state.runId || state.status !== "playing") {
        return state;
      }
      const plan = currentPlan(state);
      const max =
        plan.waitPoint && !state.confirmed.supplementedApplicationId
          ? plan.waitPoint.atMs
          : plan.durationMs;
      const anchorNow = state.anchorNowMs ?? command.nowMs;
      const playheadMs = settlePlayhead(
        {
          nowMs: anchorNow,
          playheadMs: state.anchorPlayheadMs,
          rate: state.rate,
        },
        command.nowMs,
        max,
      );
      const status = statusAt(state, playheadMs);
      return {
        ...state,
        playheadMs,
        status: status === "paused" ? "playing" : status,
        anchorNowMs: anchorNow,
        anchorPlayheadMs: state.anchorPlayheadMs,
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
