import { FIXTURES } from "../content/fixtures";
import { RETRIEVAL_CANDIDATES } from "../content/scenes";
import { getScenarioCard, SCENARIO_CARDS, SESSION_PUBLIC } from "../content/public";
import { OFFLINE_STEP_IDS, ONLINE_STEP_IDS, STAGE_TITLES, STEPS } from "../content/steps";
import { project } from "../core/project";
import { buildPlan } from "../core/plan";
import type {
  DetailView,
  EvidenceView,
  Frame,
  GraphNodeView,
  OnlineStepId,
  Plan,
  PlayerState,
  SceneKind,
  StageId,
  StageView,
  Visit,
  VisitStatus,
  VisitView,
} from "../types/contract";

function laneRank(stepId: OnlineStepId): number {
  const lane = STEPS[stepId].lane;
  if (lane === "tool") {
    return 0;
  }
  if (lane === "retrieval") {
    return 1;
  }
  return 2;
}

export function pickAutoFocus(plan: Plan, playheadMs: number): string | null {
  const active = plan.visits.filter(
    (visit) => visit.startMs <= playheadMs && playheadMs < visit.endMs,
  );
  if (active.length === 0) {
    const done = plan.visits.filter((visit) => visit.endMs <= playheadMs);
    const last = done.at(-1);
    const next = plan.visits.find((visit) => visit.startMs > playheadMs);
    // 结果在本步终点提交，自动镜头保留到下一步真正开始。
    if (last && next && playheadMs < next.startMs) return last.key;
    return last?.key ?? null;
  }
  // 同一时刻先结算全部结束事件、再发生转移：恰在步骤终点时，刚结束步骤的结果先落地这一帧。
  // 若还有更早开始且仍在执行的实例（分支先结束的停点），仍按 §5.1 聚焦仍在运行的步骤。
  const runningBefore = active.some((visit) => visit.startMs < playheadMs);
  if (!runningBefore) {
    const settled = plan.visits.filter(
      (visit) =>
        visit.endMs === playheadMs &&
        plan.events.some((event) => event.visitKey === visit.key && event.atMs === playheadMs),
    );
    const justSettled = settled.at(-1);
    if (justSettled) return justSettled.key;
  }
  const latestStart = Math.max(...active.map((visit) => visit.startMs));
  const newest = active.filter((visit) => visit.startMs === latestStart);
  newest.sort((a, b) => laneRank(a.stepId) - laneRank(b.stepId));
  return newest[0]?.key ?? null;
}

function visitStatus(
  visit: Visit,
  playheadMs: number,
  waiting: boolean,
  waitAt: number | undefined,
): VisitStatus {
  if (waiting && waitAt !== undefined && playheadMs >= waitAt && visit.endMs <= waitAt) {
    if (visit.stepId === "P3") {
      return "waiting";
    }
  }
  if (visit.startMs <= playheadMs && playheadMs < visit.endMs) {
    return "active";
  }
  if (visit.endMs <= playheadMs) {
    if ((visit.stepId === "R6" && visit.outcome === "证据不足") || visit.outcome === "超时" || visit.outcome === "拒绝" || visit.outcome === "拦截") {
      return "failed";
    }
    if (visit.outcome === "需补充") {
      return "waiting";
    }
    return "done";
  }
  return "pending";
}

function toVisitView(
  visit: Visit,
  playheadMs: number,
  waiting: boolean,
  waitAt: number | undefined,
): VisitView {
  const duration = visit.endMs - visit.startMs;
  const raw = duration <= 0 ? 0 : (playheadMs - visit.startMs) / duration;
  const localProgress = Math.min(1, Math.max(0, raw));
  return {
    key: visit.key,
    stepId: visit.stepId,
    title: STEPS[visit.stepId].title,
    status: visitStatus(visit, playheadMs, waiting, waitAt),
    attempt: visit.attempt,
    startMs: visit.startMs,
    endMs: visit.endMs,
    localProgress: visit.endMs <= playheadMs ? 1 : visit.startMs > playheadMs ? 0 : localProgress,
    outcome: visit.endMs <= playheadMs ? visit.outcome : "",
    reason: visit.endMs <= playheadMs ? visit.reason : "",
  };
}

function graphNodes(plan: Plan, playheadMs: number, waiting: boolean): GraphNodeView[] {
  return ONLINE_STEP_IDS.map((stepId) => {
    const visits = plan.visits.filter((visit) => visit.stepId === stepId);
    const reachable = visits.some((visit) => visit.startMs <= plan.durationMs);
    const latest = [...visits].reverse().find((visit) => visit.startMs <= playheadMs) ?? visits[0];
    let status: VisitStatus = "pending";
    if (visits.length === 0) {
      status = "skipped";
    } else if (latest) {
      status = visitStatus(latest, playheadMs, waiting, plan.waitPoint?.atMs);
      if (waiting && stepId === "P3") {
        status = "waiting";
      }
    }
    return {
      stepId,
      title: STEPS[stepId].title,
      stage: STEPS[stepId].stage === 0 ? 1 : STEPS[stepId].stage,
      lane: STEPS[stepId].lane,
      status,
      attempt: latest?.attempt ?? 0,
      visitKeys: visits.map((visit) => visit.key),
      reachable: visits.length > 0 && reachable,
      explanation:
        visits.length === 0
          ? "本情景未选择该步骤"
          : latest && latest.startMs > playheadMs
            ? "尚未到达该步骤"
            : STEPS[stepId].explanation,
    };
  });
}

function stages(plan: Plan, playheadMs: number): StageView[] {
  return ([1, 2, 3, 4, 5, 6] as StageId[]).map((id) => {
    if (plan.skippedStages.includes(id)) {
      return { id, title: STAGE_TITLES[id], status: "skipped" };
    }
    const visits = plan.visits.filter((visit) => STEPS[visit.stepId].stage === id);
    const started = visits.some((visit) => visit.startMs <= playheadMs);
    const active = visits.some((visit) => visit.startMs <= playheadMs && playheadMs < visit.endMs);
    const done = visits.length > 0 && visits.every((visit) => visit.endMs <= playheadMs);
    return {
      id,
      title: STAGE_TITLES[id],
      status: done ? "done" : active ? "active" : started ? "active" : "pending",
    };
  });
}

function currentStage(plan: Plan, playheadMs: number, status: PlayerState["status"]): StageId | 0 {
  if (status === "ready") {
    return 0;
  }
  const active = plan.visits.filter(
    (visit) => visit.startMs <= playheadMs && playheadMs < visit.endMs,
  );
  if (active[0]) {
    const stage = STEPS[active[0].stepId].stage;
    return stage === 0 ? 1 : stage;
  }
  const last = [...plan.visits].reverse().find((visit) => visit.endMs <= playheadMs);
  if (!last) {
    return 1;
  }
  const stage = STEPS[last.stepId].stage;
  return stage === 0 ? 1 : stage;
}

function detailFor(
  plan: Plan,
  state: PlayerState,
  focusKey: string | null,
  projectionOutputReady: (visit: Visit) => boolean,
): DetailView {
  if (state.selectedOfflineStepId || state.inspection?.mode === "offline") {
    const id = state.selectedOfflineStepId ?? OFFLINE_STEP_IDS[state.inspection?.stepIndex ?? 0] ?? "K1";
    const step = STEPS[id];
    return {
      visitKey: null,
      stepId: id,
      title: `${id} · ${step.title}`,
      explanation: step.explanation,
      input: step.input,
      action: step.action,
      output: step.output,
      destination: step.destination,
      stateChanges: step.stateChanges,
      status: "done",
      localProgress: 1,
      blockedReason: null,
      outputReady: true,
    };
  }
  if (!focusKey && state.status === "ready") {
    const card = getScenarioCard(state.scenarioId);
    return {
      visitKey: null,
      stepId: null,
      title: "等待发送",
      explanation: card.summary,
      input: card.question,
      action: "选择情景后发送并演示",
      output: "尚未建立运行",
      destination: "发送后进入接收问题",
      stateChanges: [],
      status: "pending",
      localProgress: 0,
      blockedReason: null,
      outputReady: false,
    };
  }
  const visit = plan.visits.find((item) => item.key === focusKey);
  if (!visit) {
    return {
      visitKey: null,
      stepId: null,
      title: "不可达步骤",
      explanation: "该步骤在本情景中不会执行。",
      input: "—",
      action: "—",
      output: "—",
      destination: "—",
      stateChanges: [],
      status: "blocked",
      localProgress: 0,
      blockedReason: plan.waitPoint && !state.confirmed.supplementedApplicationId
        ? "须先补充出差申请编号，才能继续执行。"
        : "本次未选择该分支或未满足执行条件，无可查看的输出。",
      outputReady: false,
    };
  }
  const step = STEPS[visit.stepId];
  const started = visit.startMs <= state.playheadMs;
  const outputReady = projectionOutputReady(visit);
  return {
    visitKey: visit.key,
    stepId: visit.stepId,
    title: `${visit.stepId}${visit.attempt > 1 ? ` · 第 ${visit.attempt} 次` : ""} · ${step.title}`,
    explanation: step.explanation,
    input: started ? step.input : "尚未到达",
    action: started ? step.action : "尚未到达",
    output: outputReady ? `${step.output}（${visit.outcome}）` : started ? "输出尚未发生" : "尚未到达",
    destination: step.destination,
    stateChanges: outputReady ? step.stateChanges : started ? ["本步进行中"] : [],
    status: visitStatus(visit, state.playheadMs, state.status === "waiting", plan.waitPoint?.atMs),
    localProgress: toVisitView(visit, state.playheadMs, state.status === "waiting", plan.waitPoint?.atMs)
      .localProgress,
    blockedReason: started ? null : "尚未到达该步骤",
    outputReady,
  };
}

function evidenceFor(state: PlayerState, projection: ReturnType<typeof project>): EvidenceView | null {
  if (!state.evidenceClaimId) {
    return null;
  }
  const claim = projection.claims.find((item) => item.id === state.evidenceClaimId);
  if (!claim) {
    return null;
  }
  const fact = projection.facts.find((item) => item.id === claim.factId);
  const related = projection.facts.filter((item) =>
    item.id.startsWith(`${claim.target}.`) || fact?.parents.includes(item.id) ||
    (claim.target === "C" && item.id === "B.clause"),
  );
  return {
    claimId: claim.id,
    title: claim.label,
    facts: related,
    highlight: claim.target,
  };
}

function sceneKind(state: PlayerState, plan: Plan, focusKey: string | null): SceneKind {
  if (state.selectedOfflineStepId || state.inspection?.mode === "offline") {
    return "offline";
  }
  if (state.inspection?.mode === "principle") {
    const visit = plan.visits.find((item) => item.key === focusKey);
    return visit ? STEPS[visit.stepId].scene : "graph";
  }
  if (!state.expanded && state.status !== "ready") {
    return "graph";
  }
  const visit = plan.visits.find((item) => item.key === focusKey);
  return visit ? STEPS[visit.stepId].scene : "graph";
}

export function assembleFrame(state: PlayerState): Frame {
  const card = getScenarioCard(state.scenarioId);
  const plan = buildPlan(state.confirmed);
  if (state.status === "ready") {
    return {
      status: "ready",
      scenarioId: state.scenarioId,
      scenarioCards: SCENARIO_CARDS,
      question: card.question,
      price: null,
      retrievalIds: [],
      session: SESSION_PUBLIC,
      playheadMs: 0,
      durationMs: plan.durationMs,
      rate: state.rate,
      runId: state.runId,
      expanded: state.expanded,
      stages: ([1, 2, 3, 4, 5, 6] as StageId[]).map((id) => ({
        id,
        title: STAGE_TITLES[id],
        status: "pending",
      })),
      graphNodes: ONLINE_STEP_IDS.map((stepId) => ({
        stepId,
        title: STEPS[stepId].title,
        stage: STEPS[stepId].stage === 0 ? 1 : STEPS[stepId].stage,
        lane: STEPS[stepId].lane,
        status: "pending",
        attempt: 0,
        visitKeys: [],
        reachable: false,
        explanation: "发送后才会执行",
      })),
      activeVisits: [],
      visits: [],
      messages: [],
      facts: [],
      claims: [],
      scene: {
        kind: "graph",
        title: "首屏",
        principle: false,
        localStepIndex: 0,
        localStepCount: 0,
        localSteps: [],
        localProgress: 0,
        frozen: true,
      },
      detail: detailFor(plan, state, null, () => false),
      evidence: null,
      controls: {
        canSend: true,
        canPause: false,
        canResume: false,
        canStep: false,
        canSeek: false,
        canReplay: false,
        canSupplement: false,
        canChangeRate: false,
      },
      focusVisitKey: null,
      inspection: null,
      badges: { simulated: true, principle: false },
      narration: "选择预设情景，发送后开始演示。首屏不会自动播放。",
      teachingCompare: null,
      draft: null,
      highlightPath: [],
      generatedTokens: [],
    };
  }

  const projection = project(plan, state.playheadMs);
  const autoFocus = pickAutoFocus(plan, state.playheadMs);
  const focusVisitKey = state.selectedOfflineStepId
    ? null
    : state.manualFocus
      ? state.focusVisitKey
      : autoFocus;
  const visits = plan.visits.map((visit) =>
    toVisitView(visit, state.playheadMs, state.status === "waiting", plan.waitPoint?.atMs),
  );
  const focusVisit = plan.visits.find((visit) => visit.key === focusVisitKey);
  const principleSteps =
    state.selectedOfflineStepId || state.inspection?.mode === "offline"
      ? OFFLINE_STEP_IDS.map((id) => STEPS[id].title)
      : (focusVisit && STEPS[focusVisit.stepId].principleSteps) || [];
  const principle = Boolean(state.inspection) && !state.selectedOfflineStepId;
  const evidence = evidenceFor(state, projection);
  const waiting = state.status === "waiting";
  const ended = state.status === "ended";
  const fixture = FIXTURES[state.scenarioId];
  const recalling = visits.some((visit) => visit.stepId === "R4" && visit.startMs <= state.playheadMs);

  return {
    status: state.status,
    scenarioId: state.scenarioId,
    scenarioCards: SCENARIO_CARDS,
    question: card.question,
    price: fixture.price,
    retrievalIds: recalling
      ? RETRIEVAL_CANDIDATES.filter((item) => !item.keep || fixture.lodgingClauseAvailable).map((item) => item.id)
      : [],
    session: SESSION_PUBLIC,
    playheadMs: state.playheadMs,
    durationMs: plan.durationMs,
    rate: state.rate,
    runId: state.runId,
    expanded: state.expanded,
    stages: stages(plan, state.playheadMs),
    graphNodes: graphNodes(plan, state.playheadMs, waiting),
    activeVisits: visits.filter((visit) => visit.status === "active"),
    visits,
    messages: projection.messages,
    facts: projection.facts,
    claims: projection.claims,
    scene: {
      kind: sceneKind(state, plan, focusVisitKey),
      title: principle
        ? state.inspection?.mode === "offline"
          ? "知识从哪里来？"
          : "原理示意"
        : STAGE_TITLES[(currentStage(plan, state.playheadMs, state.status) || 1) as StageId],
      principle,
      localStepIndex: state.inspection?.stepIndex ?? 0,
      localStepCount: principleSteps.length,
      localSteps: principleSteps,
      localProgress: focusVisit
        ? toVisitView(focusVisit, state.playheadMs, waiting, plan.waitPoint?.atMs).localProgress
        : 0,
      frozen: state.status !== "playing" || principle,
    },
    detail: detailFor(plan, state, focusVisitKey, (visit) => visit.endMs <= state.playheadMs),
    evidence,
    controls: {
      canSend: false,
      canPause: state.status === "playing",
      canResume: state.status === "paused" && !principle && !evidence,
      canStep: !waiting && !principle,
      canSeek: false,
      canReplay: true,
      canSupplement: waiting && !principle,
      canChangeRate: false,
    },
    focusVisitKey,
    inspection: state.inspection,
    badges: { simulated: true, principle },
    waitPoint: plan.waitPoint,
    narration:
      (waiting
        ? "正在等待补充出差申请编号。等待不是暂停。"
        : ended
          ? "演示结束。可回看步骤、打开证据或更换情景。"
          : focusVisit
            ? STEPS[focusVisit.stepId].explanation
            : card.summary),
    teachingCompare: projection.teachingCompare,
    draft: projection.draft,
    generatedTokens: projection.generatedTokens,
    highlightPath: evidence
      ? [
          evidence.highlight,
          ...(projection.claims.find((claim) => claim.id === evidence.claimId)?.visitKeys ?? []),
        ]
      : [],
  };
}

export function currentPlan(state: PlayerState): Plan {
  return buildPlan(state.confirmed);
}
