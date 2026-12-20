import { STEPS } from "../../content/steps";
import { getScenarioCard } from "../../content/public";
import {
  DELTA_YUAN,
  FACT_SOURCE,
  FIXTURES,
  LIMIT_YUAN,
  POLICY_SENTENCE,
  PRICE_YUAN,
} from "../../content/fixtures";
import type {
  ConfirmedInput,
  EventKind,
  EventPayload,
  OnlineStepId,
  Plan,
  PlanEvent,
  ScenarioId,
  StageId,
  Visit,
} from "../../types/contract";

interface BuildCursor {
  visits: Visit[];
  events: PlanEvent[];
  order: number;
}

function visitKey(stepId: OnlineStepId, attempt: number): string {
  return `${stepId}#${attempt}`;
}

function addVisit(
  cursor: BuildCursor,
  stepId: OnlineStepId,
  startMs: number,
  attempt: number,
  outcome: string,
  reason: string,
): Visit {
  const durationMs = STEPS[stepId].durationMs;
  const visit: Visit = {
    key: visitKey(stepId, attempt),
    stepId,
    startMs,
    endMs: startMs + durationMs,
    outcome,
    reason,
    attempt,
  };
  cursor.visits.push(visit);
  return visit;
}

function addSerial(
  cursor: BuildCursor,
  stepIds: readonly OnlineStepId[],
  startMs: number,
  attempt: number,
  outcome: string,
  reason: string,
): number {
  let t = startMs;
  for (const stepId of stepIds) {
    const visit = addVisit(cursor, stepId, t, attempt, outcome, reason);
    t = visit.endMs;
  }
  return t;
}

function pushEvent(
  cursor: BuildCursor,
  atMs: number,
  visit: Visit,
  kind: EventKind,
  payload: EventPayload,
  orderBias = 0,
): void {
  cursor.events.push({
    atMs,
    visitKey: visit.key,
    kind,
    payload,
    order: cursor.order + orderBias,
  });
  cursor.order += 1;
}

function uniqueSorted(values: number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

function stageOf(stepId: OnlineStepId): StageId {
  const stage = STEPS[stepId].stage;
  if (stage === 0) {
    throw new Error(`在线步骤 ${stepId} 缺少阶段`);
  }
  return stage;
}

function skippedStages(visits: Visit[]): StageId[] {
  const present = new Set(visits.map((visit) => stageOf(visit.stepId)));
  return ([1, 2, 3, 4, 5, 6] as StageId[]).filter((stage) => !present.has(stage));
}

function finalize(
  scenarioId: ScenarioId,
  confirmed: ConfirmedInput,
  cursor: BuildCursor,
  waitPoint: Plan["waitPoint"],
  truncated: boolean,
): Plan {
  const events = [...cursor.events].sort((a, b) => {
    if (a.atMs !== b.atMs) {
      return a.atMs - b.atMs;
    }
    return a.order - b.order;
  });
  const durationMs = truncated
    ? (waitPoint?.atMs ?? 0)
    : Math.max(0, ...cursor.visits.map((visit) => visit.endMs));
  const stageStarts = uniqueSorted(
    cursor.visits.map((visit) => visit.startMs).filter((start, index, all) => {
      const visit = cursor.visits.find((item) => item.startMs === start);
      if (!visit) {
        return false;
      }
      const stage = stageOf(visit.stepId);
      return (
        all.indexOf(start) === index &&
        !cursor.visits.some(
          (item) => item.startMs < start && stageOf(item.stepId) === stage,
        )
      );
    }),
  );
  const stageStops = uniqueSorted([
    ...stageStarts,
    ...(waitPoint ? [waitPoint.atMs] : []),
    durationMs,
  ]);
  const stepStops = uniqueSorted([
    ...cursor.visits.flatMap((visit) => [visit.startMs, visit.endMs]),
    ...(waitPoint ? [waitPoint.atMs] : []),
    durationMs,
  ]);
  return {
    scenarioId,
    confirmed,
    visits: cursor.visits,
    events,
    durationMs,
    stageStops,
    stepStops,
    waitPoint,
    skippedStages: skippedStages(cursor.visits),
  };
}

function addIntake(cursor: BuildCursor, question: string): number {
  const end = addSerial(cursor, ["I1", "I2", "I3", "P1", "P2"], 0, 1, "完成", "主线接收与识别");
  const i1 = cursor.visits[0];
  if (!i1) {
    throw new Error("缺少 I1");
  }
  pushEvent(cursor, 0, i1, "user_message", { text: question }, 0);
  return end;
}

function commitA(cursor: BuildCursor, visit: Visit): void {
  pushEvent(cursor, visit.endMs, visit, "fact", {
    factId: "A.status",
    value: "已通过",
    source: FACT_SOURCE.A,
    parents: ["A"],
  });
  pushEvent(cursor, visit.endMs, visit, "fact", {
    factId: "A.applicationId",
    value: "TR-042",
    source: FACT_SOURCE.A,
    parents: ["A"],
  });
  pushEvent(cursor, visit.endMs, visit, "note", {
    text: "T4 已取得审批状态",
  });
}

function commitB(cursor: BuildCursor, visit: Visit): void {
  pushEvent(cursor, visit.endMs, visit, "fact", {
    factId: "B.limit",
    value: String(LIMIT_YUAN),
    unit: "元/晚",
    source: FACT_SOURCE.B,
    parents: ["B"],
  });
  pushEvent(cursor, visit.endMs, visit, "fact", {
    factId: "B.clause",
    value: POLICY_SENTENCE,
    source: FACT_SOURCE.B,
    parents: ["B"],
  });
}

function commitC(cursor: BuildCursor, visit: Visit): void {
  pushEvent(cursor, visit.endMs, visit, "fact", {
    factId: "C.delta",
    value: String(DELTA_YUAN),
    unit: "元/晚",
    source: FACT_SOURCE.C,
    parents: ["U.price", "B.limit"],
  });
  pushEvent(cursor, visit.endMs, visit, "fact", {
    factId: "C.formula",
    value: `${PRICE_YUAN} − ${LIMIT_YUAN} = ${DELTA_YUAN}`,
    unit: "元/晚",
    source: FACT_SOURCE.C,
    parents: ["U.price", "B.limit"],
  });
}

function addGeneration(
  cursor: BuildCursor,
  startMs: number,
  badDraft: boolean,
  tokens: readonly [string, string],
): { endMs: number; g7: Visit; g8: Visit } {
  const gStart = addSerial(cursor, ["G1", "G2", "G3", "G4", "G5", "G6"], startMs, 1, "完成", "生成示意");
  const g7 = addVisit(cursor, "G7", gStart, 1, "完成", "两轮各追加一枚 Token");
  const firstAt = g7.startMs + 2000;
  const secondAt = g7.startMs + 4000;
  pushEvent(cursor, firstAt, g7, "token", { round: 1, token: tokens[0] });
  pushEvent(cursor, secondAt, g7, "token", { round: 2, token: tokens[1] });
  const g8 = addVisit(cursor, "G8", g7.endMs, 1, badDraft ? "草稿待核验" : "完成", "还原为待核验草稿");
  pushEvent(cursor, g8.endMs, g8, "draft", {
    complete: true,
    fields: badDraft
      ? [
          { name: "申请状态", value: "已通过", source: "A.status" },
          { name: "住宿上限", value: "600 元/晚", source: "B.limit" },
          { name: "差额", value: "待核验", source: "草稿" },
        ]
      : [
          { name: "申请状态", value: "已通过", source: "A.status" },
          { name: "住宿上限", value: "600 元/晚", source: "B.limit" },
          { name: "差额", value: "50 元/晚", source: "C.delta" },
        ],
    teachingWrongValue: badDraft ? "500" : undefined,
  });
  return { endMs: g8.endMs, g7, g8 };
}

function addPartialGeneration(
  cursor: BuildCursor,
  startMs: number,
  fields: { name: string; value: string; source: string }[],
  tokens: readonly [string, string],
): number {
  const gStart = addSerial(cursor, ["G1", "G2", "G3", "G4", "G5", "G6"], startMs, 1, "完成", "生成示意");
  const g7 = addVisit(cursor, "G7", gStart, 1, "完成", "两轮各追加一枚 Token");
  pushEvent(cursor, g7.startMs + 2000, g7, "token", { round: 1, token: tokens[0] });
  pushEvent(cursor, g7.startMs + 4000, g7, "token", { round: 2, token: tokens[1] });
  const g8 = addVisit(cursor, "G8", g7.endMs, 1, "完成", "还原为待核验草稿");
  pushEvent(cursor, g8.endMs, g8, "draft", { complete: true, fields });
  return g8.endMs;
}

function deliver(
  cursor: BuildCursor,
  visit: Visit,
  atMs: number,
  messageId: string,
  segments: { kind: "text"; text: string }[] | ({ kind: "text"; text: string } | { kind: "claim"; text: string; claimId: string })[],
): void {
  pushEvent(cursor, atMs, visit, "deliver_sentence", { messageId, segments });
}

export function buildPlan(confirmed: ConfirmedInput): Plan {
  const scenarioId = confirmed.scenarioId;
  const card = getScenarioCard(scenarioId);
  const fixture = FIXTURES[scenarioId];
  const cursor: BuildCursor = { visits: [], events: [], order: 0 };
  const afterP2 = addIntake(cursor, card.question);

  if (scenarioId === "S1") {
    const p3a = addVisit(cursor, "P3", afterP2, 1, "需补充", "缺少出差申请编号");
    pushEvent(cursor, p3a.endMs, p3a, "assistant_prompt", {
      text: "请提供出差申请编号",
    });
    const waitPoint = { atMs: p3a.endMs, reason: "等待补充出差申请编号" };
    if (!confirmed.supplementedApplicationId) {
      return finalize(scenarioId, confirmed, cursor, waitPoint, true);
    }
    const p3b = addVisit(cursor, "P3", waitPoint.atMs, 2, "可执行", "已补充 TR-042");
    pushEvent(cursor, p3b.startMs, p3b, "user_supplement", { text: "TR-042" }, 20);
    const afterP4 = addSerial(cursor, ["P4"], p3b.endMs, 1, "仅工具", "只查单据");
    const afterTool = addSerial(cursor, ["T1", "T2", "T3", "T4"], afterP4, 1, "完成", "本人单据查询");
    const t4 = cursor.visits.find((visit) => visit.stepId === "T4");
    if (!t4) {
      throw new Error("S1 缺少 T4");
    }
    commitA(cursor, t4);
    const afterM1 = addSerial(cursor, ["M1"], afterTool, 1, "完成", "仅工具分支汇合");
    const afterM4 = addSerial(cursor, ["M4"], afterM1, 1, "完成", "只带审批事实");
    const afterG = addPartialGeneration(
      cursor,
      afterM4,
      [{ name: "申请状态", value: "已通过", source: "A.status" }],
      ["已通过", "。"],
    );
    const v1 = addVisit(cursor, "V1", afterG, 1, "通过", "字段与来源一致");
    pushEvent(cursor, v1.endMs, v1, "verify_pass", { summary: "核验通过" });
    const v2 = addVisit(cursor, "V2", v1.endMs, 1, "完成", "分句交付");
    deliver(cursor, v2, v2.startMs, "s1-a1", [
      { kind: "text", text: "你的出差申请 TR-042 " },
      { kind: "claim", text: "已通过", claimId: "claim-approved" },
      { kind: "text", text: "。" },
    ]);
    pushEvent(cursor, v2.startMs, v2, "claim", {
      claimId: "claim-approved",
      factId: "A.status",
      visitKeys: [t4.key],
      target: "A",
      label: "已通过",
    });
    addVisit(cursor, "V3", v2.endMs, 1, "完成", "可追溯审批来源");
    return finalize(scenarioId, confirmed, cursor, waitPoint, false);
  }

  const afterP4 = addSerial(cursor, ["P3", "P4"], afterP2, 1, "完成", "前提满足并选路");

  if (scenarioId === "S2") {
    addSerial(cursor, ["T1"], afterP4, 1, "完成", "选择只读查询");
    const t2 = addVisit(cursor, "T2", afterP4 + STEPS.T1.durationMs, 1, "拒绝", "非本人申请");
    pushEvent(cursor, t2.endMs, t2, "note", { text: "授权拒绝，不查询、不重试" });
    const m1 = addVisit(cursor, "M1", t2.endMs, 1, "无可用事实", "工具拒绝");
    const v2 = addVisit(cursor, "V2", m1.endMs, 1, "完成", "拒绝模板");
    deliver(cursor, v2, v2.startMs, "s2-a1", [
      { kind: "text", text: "当前账号只能查询本人的申请。" },
    ]);
    return finalize(scenarioId, confirmed, cursor, undefined, false);
  }

  const toolAttemptReason = fixture.toolTimeout ? "查询超时" : "本人单据查询";
  let toolEnd: number;
  if (fixture.toolTimeout) {
    addSerial(cursor, ["T1", "T2"], afterP4, 1, "完成", "授权通过");
    const t3a = addVisit(
      cursor,
      "T3",
      afterP4 + STEPS.T1.durationMs + STEPS.T2.durationMs,
      1,
      "超时",
      "第 1 次查询超时",
    );
    const t3b = addVisit(cursor, "T3", t3a.endMs, 2, "超时", "第 2 次查询超时");
    pushEvent(cursor, t3b.endMs, t3b, "note", { text: "T3 第二次查询超时" });
    toolEnd = t3b.endMs;
  } else {
    toolEnd = addSerial(cursor, ["T1", "T2", "T3", "T4"], afterP4, 1, "完成", toolAttemptReason);
    const t4 = cursor.visits.find((visit) => visit.stepId === "T4" && visit.attempt === 1);
    if (!t4) {
      throw new Error(`${scenarioId} 缺少 T4`);
    }
    commitA(cursor, t4);
  }

  function retrieve(startMs: number, attempt: number) {
    const selectAt = addSerial(cursor, ["R1", "R2", "R3", "R4", "R5"], startMs, attempt, "完成", "准备候选片段");
    return fixture.lodgingClauseAvailable
      ? addVisit(cursor, "R6", selectAt, attempt, "命中", "找到适用住宿条款")
      : addVisit(cursor, "R6", selectAt, attempt, "证据不足", attempt === 1 ? "首次未找到适用条款" : "范围不变，再次未找到");
  }

  const first = retrieve(afterP4, 1);
  let retrievalEnd = first.endMs;
  if (fixture.lodgingClauseAvailable) {
    commitB(cursor, first);
  } else {
    pushEvent(cursor, first.endMs, first, "note", { text: "R6 首次失败，改写查询后重试" });
    retrievalEnd = retrieve(first.endMs, 2).endMs;
  }

  const mergeStart = Math.max(toolEnd, retrievalEnd);
  const m1 = addVisit(cursor, "M1", mergeStart, 1, "完成", "已选分支均已结束");
  let afterMerge = m1.endMs;
  const canCompute = !fixture.toolTimeout && fixture.lodgingClauseAvailable;
  const canComputeTimeout = fixture.toolTimeout && fixture.lodgingClauseAvailable;

  if (canCompute || canComputeTimeout) {
    afterMerge = addSerial(cursor, ["M2"], afterMerge, 1, "可比较", "口径一致");
    const m3 = addVisit(cursor, "M3", afterMerge, 1, "完成", "计算差额");
    commitC(cursor, m3);
    afterMerge = m3.endMs;
  }
  afterMerge = addSerial(cursor, ["M4"], afterMerge, 1, "完成", "组装上下文");

  if (scenarioId === "S3") {
    const afterG = addPartialGeneration(
      cursor,
      afterMerge,
      [
        { name: "申请状态", value: "已通过", source: "A.status" },
        { name: "制度", value: "未找到适用的上海住宿标准", source: "检索" },
      ],
      ["已通过", "。"],
    );
    const v1 = addVisit(cursor, "V1", afterG, 1, "通过", "仅使用已确认事实");
    pushEvent(cursor, v1.endMs, v1, "verify_pass", { summary: "核验通过" });
    const v2 = addVisit(cursor, "V2", v1.endMs, 1, "完成", "分句交付");
    const t4 = cursor.visits.find((visit) => visit.stepId === "T4");
    deliver(cursor, v2, v2.startMs, "s3-a1", [
      { kind: "text", text: "你的出差申请 TR-042 " },
      { kind: "claim", text: "已通过", claimId: "claim-approved" },
      { kind: "text", text: "。未找到适用的上海住宿标准，请向差旅管理员确认。" },
    ]);
    if (t4) {
      pushEvent(cursor, v2.startMs, v2, "claim", {
        claimId: "claim-approved",
        factId: "A.status",
        visitKeys: [t4.key],
        target: "A",
        label: "已通过",
      });
    }
    addVisit(cursor, "V3", v2.endMs, 1, "完成", "可追溯审批来源");
    return finalize(scenarioId, confirmed, cursor, undefined, false);
  }

  if (scenarioId === "S4") {
    const afterG = addPartialGeneration(
      cursor,
      afterMerge,
      [
        { name: "审批", value: "暂时无法确认", source: "工具超时" },
        { name: "住宿上限", value: "600 元/晚", source: "B.limit" },
        { name: "差额", value: "50 元/晚", source: "C.delta" },
      ],
      ["50", "元"],
    );
    const v1 = addVisit(cursor, "V1", afterG, 1, "通过", "部分事实可交付");
    pushEvent(cursor, v1.endMs, v1, "verify_pass", { summary: "核验通过" });
    const v2 = addVisit(cursor, "V2", v1.endMs, 1, "完成", "分句交付");
    const r6 = cursor.visits.find((visit) => visit.stepId === "R6");
    const m3 = cursor.visits.find((visit) => visit.stepId === "M3");
    deliver(cursor, v2, v2.startMs, "s4-a1", [
      { kind: "text", text: "暂时无法确认审批状态，请稍后再查。按上海住宿标准，每人每晚 " },
      { kind: "claim", text: "600 元", claimId: "claim-limit" },
      { kind: "text", text: "，每晚超出 " },
      { kind: "claim", text: "50 元", claimId: "claim-delta" },
      { kind: "text", text: "。" },
    ]);
    if (r6) {
      pushEvent(cursor, v2.startMs, v2, "claim", {
        claimId: "claim-limit",
        factId: "B.limit",
        visitKeys: [r6.key],
        target: "B",
        label: "600 元",
      });
    }
    if (m3) {
      pushEvent(cursor, v2.startMs, v2, "claim", {
        claimId: "claim-delta",
        factId: "C.delta",
        visitKeys: [m3.key],
        target: "C",
        label: "50 元",
      });
    }
    addVisit(cursor, "V3", v2.endMs, 1, "完成", "可追溯制度与计算");
    return finalize(scenarioId, confirmed, cursor, undefined, false);
  }

  const generated = addGeneration(cursor, afterMerge, fixture.badDraft, ["50", "元"]);
  const v1 = addVisit(
    cursor,
    "V1",
    generated.endMs,
    1,
    fixture.badDraft ? "拦截" : "通过",
    fixture.badDraft ? "草稿差额与 C 不一致" : "字段与来源一致",
  );
  if (fixture.badDraft) {
    const interceptAt = v1.startMs + 2000;
    pushEvent(cursor, interceptAt, v1, "verify_block", {
      reason: "草稿差额与已计算事实不一致",
      wrongValue: "500",
      correctValue: "50",
    });
  } else {
    pushEvent(cursor, v1.endMs, v1, "verify_pass", { summary: "核验通过" });
  }
  const v2 = addVisit(cursor, "V2", v1.endMs, 1, "完成", fixture.badDraft ? "安全模板" : "分句交付");
  const t4 = cursor.visits.find((visit) => visit.stepId === "T4");
  const r6 = cursor.visits.find((visit) => visit.stepId === "R6");
  const m3 = cursor.visits.find((visit) => visit.stepId === "M3");
  deliver(cursor, v2, v2.startMs, `${scenarioId}-a1`, [
    { kind: "text", text: "你的出差申请 TR-042 " },
    { kind: "claim", text: "已通过", claimId: "claim-approved" },
    { kind: "text", text: "。" },
  ]);
  deliver(cursor, v2, v2.startMs + 3000, `${scenarioId}-a2`, [
    { kind: "text", text: "上海住宿标准为每人每晚 " },
    { kind: "claim", text: "600 元", claimId: "claim-limit" },
    { kind: "text", text: "。按你提供的每晚 650 元计算，每晚超出 " },
    { kind: "claim", text: "50 元", claimId: "claim-delta" },
    { kind: "text", text: "。" },
  ]);
  if (t4) {
    pushEvent(cursor, v2.startMs, v2, "claim", {
      claimId: "claim-approved",
      factId: "A.status",
      visitKeys: [t4.key],
      target: "A",
      label: "已通过",
    });
  }
  if (r6) {
    pushEvent(cursor, v2.startMs + 3000, v2, "claim", {
      claimId: "claim-limit",
      factId: "B.limit",
      visitKeys: [r6.key],
      target: "B",
      label: "600 元",
    });
  }
  if (m3) {
    pushEvent(cursor, v2.startMs + 3000, v2, "claim", {
      claimId: "claim-delta",
      factId: "C.delta",
      visitKeys: [m3.key],
      target: "C",
      label: "50 元",
    });
  }
  addVisit(cursor, "V3", v2.endMs, 1, "完成", "可追溯三处结论");
  return finalize(scenarioId, confirmed, cursor, undefined, false);
}

export function defaultConfirmed(scenarioId: ScenarioId): ConfirmedInput {
  return { scenarioId, supplementedApplicationId: null };
}
