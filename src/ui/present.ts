import type { Frame, StepId, VisitStatus } from "../types/contract";

export function nodeDisplayStatus(frame: Frame, status: VisitStatus): VisitStatus {
  if (frame.status === "waiting" && status === "skipped") {
    return "blocked";
  }
  return status;
}

export function stageDisplayStatus(frame: Frame, status: VisitStatus): VisitStatus {
  if (frame.status === "waiting" && status === "skipped") {
    return "blocked";
  }
  return status;
}

export function supplemented(frame: Frame): boolean {
  return frame.visits.some((visit) => visit.stepId === "P3" && visit.attempt > 1);
}

export function displayCopy(text: string): string {
  return text.replaceAll("对话栏", "回复区");
}

export function interceptLabel(frame: Frame, stepId: StepId | null, status: VisitStatus): string | null {
  if (stepId === "V1" && frame.teachingCompare && (status === "failed" || frame.draft?.status === "blocked")) {
    return "拦截";
  }
  return null;
}

export function hideWrongDraft(frame: Frame, text: string): boolean {
  const wrong = frame.teachingCompare?.wrongValue;
  return Boolean(wrong && (text.includes(`${wrong} 元`) || text.includes(`超出 ${wrong}`)));
}
