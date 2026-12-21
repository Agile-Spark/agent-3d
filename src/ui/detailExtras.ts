import { NODE_SPECS } from "../content/chain";
import type { NodeOp } from "../content/chain";
import { STEPS } from "../content/steps";
import type { Frame, StepId } from "../types/contract";
import { hasFact } from "./chainView";
import { displayCopy, hideWrongDraft } from "./present";

export type DetailSectionKey = "input" | "logic" | "tech" | "output";

export const DETAIL_SECTION_TITLES: Record<DetailSectionKey, string> = {
  input: "输入信息",
  logic: "执行的逻辑介绍",
  tech: "技术实现",
  output: "输出结果",
};

/** 详情面板的固定四段，顺序不可调换。 */
export const DETAIL_SECTION_ORDER: readonly DetailSectionKey[] = [
  "input",
  "logic",
  "tech",
  "output",
];

export interface DetailSectionView {
  key: DetailSectionKey;
  title: string;
  paragraphs: readonly string[];
  bullets: readonly string[];
  ops?: readonly NodeOp[];
  rule?: string;
}

export interface DetailExtras {
  simulatedData: readonly string[];
  beforeAfter: readonly string[];
  branchRetry: readonly string[];
  sections: readonly DetailSectionView[];
}

const STEP_FACT_PREFIX: Partial<Record<StepId, readonly string[]>> = {
  I1: ["U"],
  I2: ["U"],
  I3: ["S"],
  P1: ["U"],
  P2: ["U", "S"],
  P3: ["U", "S"],
  P4: ["U", "S"],
  T1: ["A"],
  T2: ["A", "S"],
  T3: ["A"],
  T4: ["A"],
  R1: ["B"],
  R2: ["B", "S"],
  R3: ["B"],
  R4: ["B"],
  R5: ["B"],
  R6: ["B"],
  M1: ["A", "B"],
  M2: ["A", "B", "C"],
  M3: ["C"],
  M4: ["A", "B", "C"],
  G1: ["A", "B", "C"],
  G2: ["A", "B", "C"],
  G3: ["A", "B", "C"],
  G4: ["A", "B", "C"],
  G5: ["A", "B", "C"],
  G6: ["A", "B", "C"],
  G7: ["A", "B", "C"],
  G8: ["A", "B", "C"],
  V1: ["A", "B", "C"],
  V2: ["A", "B", "C"],
  V3: ["A", "B", "C"],
  K1: ["B"],
  K2: ["B"],
  K3: ["B"],
  K4: ["B"],
  K5: ["B"],
};

function started(frame: Frame): boolean {
  const status = frame.detail.status;
  return (
    frame.detail.outputReady ||
    status === "active" ||
    status === "done" ||
    status === "failed" ||
    status === "waiting"
  );
}

/** 当前停点尚未揭示的结果值不在静态说明里出现。 */
export function maskUnrevealed(frame: Frame, text: string): string {
  let out = text;
  if (!hasFact(frame, "A.status")) {
    out = out.replaceAll("已通过", "审批状态");
  }
  if (!hasFact(frame, "B.limit")) {
    out = out.replaceAll("600 元", "制度上限").replaceAll("600", "制度上限");
  }
  if (!hasFact(frame, "C.delta")) {
    out = out
      .replaceAll("超出 50", "超出标准")
      .replaceAll("50 元/晚", "差额")
      .replaceAll("50 元", "差额");
  }
  if (frame.price === null) {
    out = out.replaceAll("650", "报价");
  }
  return out;
}

function factLines(frame: Frame, stepId: StepId): string[] {
  const prefixes = STEP_FACT_PREFIX[stepId] ?? [];
  if (prefixes.length === 0) {
    return [];
  }
  return frame.facts
    .filter((fact) => prefixes.some((prefix) => fact.id === prefix || fact.id.startsWith(`${prefix}.`)))
    .map((fact) => `上游事实 ${fact.id} = ${fact.value}${fact.unit ? ` ${fact.unit}` : ""}（${fact.source}）`);
}

function recallRevealed(frame: Frame, stepId: StepId): boolean {
  if (!["R5", "R6"].includes(stepId) || frame.retrievalIds.length === 0) {
    return false;
  }
  return frame.visits.some((visit) => visit.stepId === "R4" && visit.endMs <= frame.playheadMs);
}

/** 输入段可见的模拟数据与来源；只取已揭示的字段。 */
function inputSimulated(
  frame: Frame,
  stepId: StepId,
  offline: boolean,
  blocked: boolean,
): string[] {
  const lines: string[] = [];
  if (frame.status === "ready") {
    lines.push(`问题：${frame.question}（情景卡）`);
    return lines;
  }
  if (blocked) {
    return lines;
  }
  if (offline) {
    lines.push("制度素材：虚构演示制度与片段索引，提问前已备好。");
  } else {
    lines.push(`问题：${frame.question}（U · 员工输入）`);
  }
  if (!offline && !started(frame)) {
    lines.push("本步模拟数据尚未产生。");
    return lines;
  }
  if (!offline && frame.price !== null && ["P2", "M3", "V1"].includes(stepId)) {
    lines.push(`报价：${frame.price} 元/晚（U · 员工输入）`);
  }
  lines.push(...factLines(frame, stepId));
  if (!offline && recallRevealed(frame, stepId)) {
    lines.push(`召回候选：${frame.retrievalIds.join("、")}（R4 双路召回）`);
  }
  if (frame.draft && ["V1", "V2", "V3"].includes(stepId)) {
    for (const field of frame.draft.fields) {
      lines.push(`草稿字段 ${field.name}：${field.value}`);
    }
  }
  if (frame.generatedTokens.length > 0 && stepId === "G8") {
    lines.push(`已生成 Token：${frame.generatedTokens.join(" ")}`);
  }
  return lines;
}

/** 输出段可见的模拟数据；草稿与 Token 只在本步输出事件生效后出现。 */
function outputSimulated(frame: Frame, stepId: StepId, blocked: boolean): string[] {
  const lines: string[] = [];
  if (blocked) {
    return lines;
  }
  if (frame.draft && stepId === "G8") {
    for (const field of frame.draft.fields) {
      lines.push(`草稿字段 ${field.name}：${field.value}`);
    }
  }
  if (frame.generatedTokens.length > 0 && stepId === "G7") {
    lines.push(`已生成 Token：${frame.generatedTokens.join(" ")}`);
  }
  return lines;
}

function sectionView(
  key: DetailSectionKey,
  content: Omit<DetailSectionView, "key" | "title">,
): DetailSectionView {
  return { key, title: DETAIL_SECTION_TITLES[key], ...content };
}

export function detailExtras(
  frame: Frame,
  stepId: StepId | null = frame.detail.stepId,
): DetailExtras {
  const detail = frame.detail;
  const spec = stepId ? NODE_SPECS[stepId] : undefined;
  const offline = Boolean(stepId?.startsWith("K"));
  const blocked = Boolean(detail.blockedReason) || (!offline && !detail.stepId);

  const visits = detail.stepId ? frame.visits.filter((visit) => visit.stepId === detail.stepId) : [];
  const current = visits.find((visit) => visit.key === detail.visitKey) ?? visits.at(-1);
  const graphNode = stepId ? frame.graphNodes.find((node) => node.stepId === stepId) : undefined;

  const beforeAfter: string[] = [];
  if (detail.stateChanges.length === 0) {
    beforeAfter.push("本步尚无状态变化。");
  } else {
    for (const change of detail.stateChanges) {
      beforeAfter.push(`变更前：本步开始前 → 变更后：${change}`);
    }
  }

  const branchRetry: string[] = [];
  if (detail.blockedReason) {
    branchRetry.push(detail.blockedReason);
  }
  if (graphNode?.status === "skipped") {
    branchRetry.push(graphNode.explanation);
  }
  if (frame.waitPoint && frame.status === "waiting" && detail.stepId === "P3") {
    branchRetry.push(frame.waitPoint.reason);
  }
  if (current) {
    if (current.attempt > 1) {
      branchRetry.push(`第 ${current.attempt} 次执行`);
    }
    if (current.reason) {
      branchRetry.push(`原因：${current.reason}`);
    }
    if (current.outcome) {
      branchRetry.push(`结果：${current.outcome}`);
    }
  }
  if (visits.length > 1) {
    for (const visit of visits) {
      if (visit.startMs <= frame.playheadMs) {
        branchRetry.push(
          `${visit.key}：${visit.outcome || "进行中"}；${visit.reason || "无额外原因"}`,
        );
      }
    }
  }
  if (branchRetry.length === 0) {
    branchRetry.push("本步无分支或重试。");
  }

  if (!stepId || !spec) {
    const simulatedData =
      detail.blockedReason && !started(frame) && detail.status !== "skipped"
        ? ["本步尚无可见模拟数据。"]
        : [];
    return { simulatedData, beforeAfter, branchRetry, sections: [] };
  }

  const step = STEPS[stepId];

  const inputBullets: string[] = [];
  const inputParagraphs: string[] = [];
  if (blocked) {
    inputParagraphs.push("本步没有执行，没有可查看的输入或上游产物。");
    inputBullets.push(`该步设计输入：${displayCopy(step.input)}`);
  } else if (frame.status === "ready") {
    inputParagraphs.push(`本步尚未开始。设计输入：${displayCopy(step.input)}`);
  } else {
    inputParagraphs.push(`本步输入：${displayCopy(detail.input)}`);
    if (detail.status === "waiting") {
      inputParagraphs.push(`等待中：${frame.waitPoint?.reason ?? "等待用户补充输入"}`);
    }
    inputBullets.push(...inputSimulated(frame, stepId, offline, blocked));
  }

  const logicSection = sectionView("logic", {
    paragraphs: [maskUnrevealed(frame, displayCopy(step.explanation))],
    bullets: [maskUnrevealed(frame, `本步动作：${displayCopy(step.action)}`)],
    ops: spec.ops,
    rule: maskUnrevealed(frame, displayCopy(spec.judge)),
  });

  const techSection = sectionView("tech", {
    paragraphs: [maskUnrevealed(frame, displayCopy(spec.tech[0] ?? ""))],
    bullets: spec.tech.slice(1).map((line) => maskUnrevealed(frame, displayCopy(line))),
  });

  const outputBullets: string[] = [];
  const outputParagraphs: string[] = [];
  if (blocked) {
    outputParagraphs.push("—");
    outputBullets.push(
      detail.blockedReason ?? (offline ? "离线旁路没有参与本轮执行。" : "本步在本情景中没有执行现场。"),
    );
    outputBullets.push("被阻断、跳过或尚未到达时，详情只解释原因，不展示输出结果。");
  } else {
    outputParagraphs.push(displayCopy(detail.output));
    outputBullets.push(`去向：${displayCopy(detail.destination)}`);
    outputBullets.push(...beforeAfter);
    outputBullets.push(...branchRetry);
    outputBullets.push(...outputSimulated(frame, stepId, blocked));
  }

  const sections: DetailSectionView[] = [
    sectionView("input", { paragraphs: inputParagraphs, bullets: inputBullets }),
    logicSection,
    techSection,
    sectionView("output", { paragraphs: outputParagraphs, bullets: outputBullets }),
  ];

  const simulatedData = [...inputSimulated(frame, stepId, offline, blocked), ...outputSimulated(frame, stepId, blocked)];

  return {
    simulatedData: simulatedData.filter((item) => !hideWrongDraft(frame, item)).map(displayCopy),
    beforeAfter: beforeAfter.filter((item) => !hideWrongDraft(frame, item)).map(displayCopy),
    branchRetry: branchRetry.filter((item) => !hideWrongDraft(frame, item)).map(displayCopy),
    sections: sections.map((section) => {
      const clean: DetailSectionView = {
        key: section.key,
        title: section.title,
        paragraphs: section.paragraphs
          .filter((item) => !hideWrongDraft(frame, item))
          .map(displayCopy),
        bullets: section.bullets.filter((item) => !hideWrongDraft(frame, item)).map(displayCopy),
        ops: section.ops,
      };
      return section.rule === undefined ? clean : { ...clean, rule: displayCopy(section.rule) };
    }),
  };
}
