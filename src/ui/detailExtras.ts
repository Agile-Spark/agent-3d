import type { Frame, StepId } from "../types/contract";
import { displayCopy, hideWrongDraft } from "./present";

export interface DetailExtras {
  simulatedData: readonly string[];
  beforeAfter: readonly string[];
  branchRetry: readonly string[];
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

function factLines(frame: Frame, stepId: StepId | null): string[] {
  if (!stepId) {
    return [];
  }
  const prefixes = STEP_FACT_PREFIX[stepId] ?? [];
  return frame.facts
    .filter((fact) => prefixes.some((prefix) => fact.id === prefix || fact.id.startsWith(`${prefix}.`)))
    .map((fact) => `${fact.id} = ${fact.value}${fact.unit ? ` ${fact.unit}` : ""}（${fact.source}）`);
}

export function detailExtras(frame: Frame): DetailExtras {
  const detail = frame.detail;
  const visits = detail.stepId ? frame.visits.filter((visit) => visit.stepId === detail.stepId) : [];
  const current = visits.find((visit) => visit.key === detail.visitKey) ?? visits.at(-1);
  const graphNode = frame.graphNodes.find((node) => node.stepId === detail.stepId);

  const simulatedData: string[] = [];
  if (frame.status === "ready") {
    simulatedData.push(`问题：${frame.question}`);
  } else if (detail.blockedReason && !started(frame) && detail.status !== "skipped") {
    simulatedData.push("本步尚无可见模拟数据。");
  } else if (!started(frame) && detail.stepId && !detail.stepId.startsWith("K")) {
    simulatedData.push("本步模拟数据尚未产生。");
  } else {
    simulatedData.push(`问题：${frame.question}`);
    if (frame.price !== null && (detail.stepId === "P2" || detail.stepId === "M3" || detail.stepId === "V1")) {
      simulatedData.push(`报价：${frame.price} 元/晚`);
    }
    simulatedData.push(...factLines(frame, detail.stepId));
    if (
      frame.retrievalIds.length > 0 &&
      detail.stepId &&
      ["R4", "R5", "R6"].includes(detail.stepId)
    ) {
      simulatedData.push(`召回候选：${frame.retrievalIds.join("、")}`);
    }
    if (frame.draft && detail.stepId && ["G8", "V1", "V2", "V3"].includes(detail.stepId)) {
      for (const field of frame.draft.fields) {
        simulatedData.push(`草稿 ${field.name}：${field.value}`);
      }
    }
    if (frame.generatedTokens.length > 0 && detail.stepId && ["G7", "G8"].includes(detail.stepId)) {
      simulatedData.push(`已生成 Token：${frame.generatedTokens.join(" ")}`);
    }
    if (simulatedData.length === 1) {
      simulatedData.push(detail.outputReady ? `输出：${detail.output}` : "当前停点尚未提交该步事实。");
    }
  }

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

  return {
    simulatedData: simulatedData.filter((item) => !hideWrongDraft(frame, item)).map(displayCopy),
    beforeAfter: beforeAfter.filter((item) => !hideWrongDraft(frame, item)).map(displayCopy),
    branchRetry: branchRetry.filter((item) => !hideWrongDraft(frame, item)).map(displayCopy),
  };
}
