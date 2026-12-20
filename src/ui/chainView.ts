import { NEXT_TOKEN_ROUNDS } from "../content/scenes";
import {
  CANONICAL_NEXT,
  CANONICAL_PREV,
  CHAIN_GROUPS,
  NODE_SPECS,
  isOfflineStep,
  isOnlineStep,
} from "../content/chain";
import { STEPS } from "../content/steps";
import type {
  Frame,
  GraphNodeView,
  OnlineStepId,
  StepId,
  VisitStatus,
} from "../types/contract";

export function nodeOf(frame: Frame, stepId: OnlineStepId): GraphNodeView | undefined {
  return frame.graphNodes.find((node) => node.stepId === stepId);
}

export function factValue(frame: Frame, factId: string): string | undefined {
  return frame.facts.find((fact) => fact.id === factId)?.value;
}

export function hasFact(frame: Frame, factId: string): boolean {
  return frame.facts.some((fact) => fact.id === factId);
}

export function stepStarted(frame: Frame, stepId: OnlineStepId): boolean {
  const node = nodeOf(frame, stepId);
  if (!node) {
    return false;
  }
  return node.status !== "pending" && node.status !== "skipped";
}

export function stepDone(frame: Frame, stepId: OnlineStepId): boolean {
  const node = nodeOf(frame, stepId);
  return node?.status === "done" || node?.status === "failed" || node?.status === "waiting";
}

export function reachableOnline(frame: Frame, stepId: OnlineStepId): boolean {
  return Boolean(nodeOf(frame, stepId)?.reachable);
}

export function toolTerminal(frame: Frame) {
  return [...frame.graphNodes].reverse().find((node) => node.lane === "tool" && node.reachable);
}

// 只沿当前实例的因果边走，不能把并行轨的下一个时间停点当作下游。
export function businessNext(frame: Frame, stepId: OnlineStepId): OnlineStepId[] {
  const attempt = nodeOf(frame, stepId)?.attempt ?? 1;
  if (stepId === "T3" || stepId === "P3" || stepId === "R6") {
    const retry = stepId === "R6" ? "R1" : stepId;
    if (frame.visits.some((visit) => visit.stepId === retry && visit.attempt === attempt + 1)) {
      return [retry];
    }
  }
  const next = CANONICAL_NEXT[stepId].filter((id) =>
    id !== stepId && !(stepId === "R6" && id === "R1") && reachableOnline(frame, id),
  );
  return stepId === "P4" ? next : next.slice(0, 1);
}

export function businessPrev(frame: Frame, stepId: OnlineStepId): OnlineStepId[] {
  if (stepId === "M1") {
    const tool = toolTerminal(frame);
    const inputs: OnlineStepId[] = tool ? [tool.stepId] : [];
    if (reachableOnline(frame, "R6")) inputs.push("R6");
    return inputs;
  }
  if ((nodeOf(frame, stepId)?.attempt ?? 0) > 1) {
    if (stepId === "R1") return ["R6"];
    if (stepId === "T3" || stepId === "P3") return [stepId];
  }
  return CANONICAL_PREV[stepId].filter((id) => reachableOnline(frame, id)).slice(0, 1);
}

export function neighborKey(frame: Frame, id: OnlineStepId, direction: -1 | 1) {
  const current = frame.visits.find((visit) => visit.key === frame.focusVisitKey);
  if (!current) return undefined;
  const visits = frame.visits.filter((visit) => visit.stepId === id);
  return direction === 1
    ? visits.find((visit) => visit.startMs >= current.endMs)?.key
    : visits.reverse().find((visit) => visit.endMs <= current.startMs)?.key;
}

export function groupStatus(frame: Frame, groupId: string): VisitStatus {
  const group = CHAIN_GROUPS.find((item) => item.id === groupId);
  if (!group) {
    return "pending";
  }
  const nodes = group.steps.map((stepId) => nodeOf(frame, stepId)).filter(Boolean);
  if (nodes.length === 0) {
    return "pending";
  }
  if (nodes.every((node) => node?.status === "skipped")) {
    return "skipped";
  }
  if (nodes.some((node) => node?.status === "waiting")) {
    return "waiting";
  }
  if (nodes.some((node) => node?.status === "active")) {
    return "active";
  }
  if (nodes.some((node) => node?.status === "failed")) {
    return "failed";
  }
  const reachable = nodes.filter((node) => node && node.status !== "skipped");
  if (reachable.length > 0 && reachable.every((node) => node?.status === "done")) {
    return "done";
  }
  if (reachable.some((node) => node && node.status !== "pending")) {
    return "active";
  }
  return "pending";
}

export function statusGlyph(status: VisitStatus): string {
  switch (status) {
    case "active":
      return "→";
    case "done":
      return "✓";
    case "waiting":
      return "❚❚";
    case "failed":
      return "!";
    case "skipped":
      return "–";
    case "blocked":
      return "×";
    default:
      return "○";
  }
}

export function relatedLinks(frame: Frame, stepId: StepId) {
  return NODE_SPECS[stepId].related.filter((link) => {
    if (isOfflineStep(link.stepId)) {
      return frame.status !== "ready";
    }
    if (isOnlineStep(link.stepId)) {
      return reachableOnline(frame, link.stepId) || frame.status === "ready";
    }
    return false;
  });
}

export function visibleInput(frame: Frame, stepId: StepId): { title: string; body: string } {
  if (frame.status === "ready") {
    return { title: STEPS[stepId].input, body: "发送后才会出现本步输入。" };
  }
  if (isOnlineStep(stepId) && !stepStarted(frame, stepId) && nodeOf(frame, stepId)?.status !== "skipped") {
    return { title: "尚未到达", body: "这一步还没有开始，不能提前展示输入结果。" };
  }
  if (isOnlineStep(stepId) && nodeOf(frame, stepId)?.status === "skipped") {
    return { title: "本情景未走此步", body: nodeOf(frame, stepId)?.explanation ?? "未选择该分支" };
  }
  switch (stepId) {
    case "I1":
      return { title: "接收员工原句", body: frame.question };
    case "I2":
      return { title: "原始输入 U", body: frame.question };
    case "I3":
      return {
        title: "独立的会话信息",
        body: `${frame.session.company} · ${frame.session.role}`,
      };
    case "P1":
      return { title: "员工原话 U", body: frame.question };
    case "P2":
      return {
        title: "U 原文 ＋ S 会话",
        body: `${frame.question} ｜ ${frame.session.role}，可读：${frame.session.readable.join("、")}`,
      };
    case "T1":
    case "T2":
    case "T3":
      return {
        title: STEPS[stepId].input,
        body:
          frame.scenarioId === "S2"
            ? "请求单号来自提问。此时尚未读取记录。"
            : frame.question.includes("TR-042") || frame.messages.some((m) => JSON.stringify(m).includes("TR-042"))
              ? "单号已进入只读请求槽。"
              : "单号槽仍待补充。",
      };
    case "M3": {
      const price = frame.price !== null ? `报价 ${frame.price} 元来自原句` : "本情景无报价";
      const limit = hasFact(frame, "B.limit") ? `上限 ${factValue(frame, "B.limit")} 元` : "上限尚未取得";
      return { title: "报价与标准", body: `${price}；${limit}` };
    }
    default:
      return { title: STEPS[stepId].input, body: STEPS[stepId].explanation };
  }
}

export function visibleOutput(frame: Frame, stepId: StepId): { title: string; body: string } {
  if (isOfflineStep(stepId)) {
    return { title: STEPS[stepId].output, body: STEPS[stepId].destination };
  }
  const node = nodeOf(frame, stepId);
  if (!node || frame.status === "ready") {
    return { title: "尚未产生", body: "发送并到达该步后，输出才会按事件出现。" };
  }
  if (node.status === "skipped") {
    return { title: "跳过", body: "本情景没有执行这一步，不补造输出。" };
  }
  const outputReady = stepDone(frame, stepId) && node.status !== "waiting";
  if (node.status === "waiting") {
    return { title: "等待补充", body: "请提供出差申请编号。等待不是暂停。" };
  }
  if (!outputReady && node.status !== "failed") {
    return { title: "输出尚未发生", body: "本步进行中，结果要等事件生效后才显示。" };
  }
  if (stepId === "T2" && node.status === "failed") {
    return { title: "拒绝", body: "当前账号只能查询本人的申请。不展示记录，也不确认是否存在。" };
  }
  if (stepId === "T3" && node.status === "failed") {
    return { title: "查询超时", body: `第 ${node.attempt} 次仍未返回。没有可用的审批状态。` };
  }
  if (stepId === "T4" && hasFact(frame, "A.status")) {
    return { title: "A · 审批状态", body: `本人申请状态：${factValue(frame, "A.status")}` };
  }
  if (stepId === "R6") {
    if (hasFact(frame, "B.limit")) {
      return {
        title: "B · 制度条款",
        body: "已取得适用住宿上限。原句与出处在选证完成后可见。",
      };
    }
    if (node.status === "failed" || node.status === "done") {
      return { title: "证据不足", body: "未找到适用的上海住宿标准。不拿其他城市条款替代。" };
    }
  }
  if (stepId === "M3" && hasFact(frame, "C.delta")) {
    return {
      title: "C · 差额",
      body: `${factValue(frame, "C.formula") ?? factValue(frame, "C.delta")} ${frame.facts.find((f) => f.id === "C.delta")?.unit ?? ""}`,
    };
  }
  if (stepId === "G8" && frame.draft) {
    return { title: "待核验草稿", body: "草稿只留在教学画布，员工侧仍无结论。" };
  }
  if (stepId === "V1" && frame.teachingCompare) {
    return { title: "已拦截", body: "草稿与已计算事实不一致，改用安全模板。" };
  }
  if (stepId === "V2") {
    const delivered = frame.messages.filter((message) => message.role === "assistant");
    if (delivered.length === 0) {
      return { title: "尚未交付", body: "核验通过前，员工侧不接收草稿。" };
    }
    return { title: "员工可见回复", body: "已按句交付。断言随对应句子开放。" };
  }
  return { title: STEPS[stepId].output, body: node.explanation };
}

export function decodeView(frame: Frame) {
  const appended = frame.generatedTokens;
  const amount = hasFact(frame, "C.delta");
  const prefix = amount ? "超出" : "";
  const candidates = amount
    ? NEXT_TOKEN_ROUNDS[appended.length]?.candidates ?? []
    : appended.length < 2 && hasFact(frame, "A.status")
      ? [{ text: appended.length ? "。" : factValue(frame, "A.status"), p: 0.7 }, { text: "其他", p: 0.3 }]
      : [];
  return { prefix, appended, candidates };
}

export function currentGroupId(frame: Frame): string {
  const stepId = frame.detail.stepId;
  if (stepId) {
    return NODE_SPECS[stepId].groupId;
  }
  const active = frame.activeVisits[0];
  if (active) {
    return NODE_SPECS[active.stepId].groupId;
  }
  return "I";
}

