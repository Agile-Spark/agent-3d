import { describe, expect, it } from "vitest";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { mutateAndValidate, validateAll, validatePlan, validateUnknownStep } from "../src/core/validate";
import type { Plan } from "../src/types/contract";

function issueText(issues: { scenarioId: string; stepId: string; message: string }[]): string {
  return issues.map((issue) => `${issue.scenarioId}/${issue.stepId}:${issue.message}`).join("|");
}

describe("Q06 构建校验", () => {
  it("六情景含 S1 两计划均通过", () => {
    expect(validateAll()).toEqual([]);
  });

  it("T4 终点提交合法，前移或后移 1ms 非法", () => {
    const plan = buildPlan(defaultConfirmed("S0"));
    const fact = plan.events.find(
      (event) => event.kind === "fact" && "factId" in event.payload && event.payload.factId === "A.status",
    );
    expect(fact?.atMs).toBe(32000);
    const early = mutateAndValidate(plan, (draft) => {
      const event = draft.events.find(
        (item) => item.kind === "fact" && "factId" in item.payload && item.payload.factId === "A.status",
      );
      if (event) {
        event.atMs = 29999;
      }
    });
    const late = mutateAndValidate(plan, (draft) => {
      const event = draft.events.find(
        (item) => item.kind === "fact" && "factId" in item.payload && item.payload.factId === "A.status",
      );
      if (event) {
        event.atMs = 32001;
      }
    });
    expect(early.length).toBeGreaterThan(0);
    expect(late.length).toBeGreaterThan(0);
    expect(early[0]?.scenarioId).toBe("S0");
    expect(early[0]?.stepId).toBe("T4");
  });

  it("重复键与非正时长会失败", () => {
    const plan = buildPlan(defaultConfirmed("S0"));
    const dup = mutateAndValidate(plan, (draft) => {
      const first = draft.visits[0];
      const second = draft.visits[1];
      if (first && second) {
        second.key = first.key;
      }
    });
    const duration = mutateAndValidate(plan, (draft) => {
      const first = draft.visits[0];
      if (first) {
        first.endMs = first.startMs;
      }
    });
    expect(dup.some((issue) => issue.message.includes("重复"))).toBe(true);
    expect(duration.some((issue) => issue.message.includes("时长"))).toBe(true);
    expect(validatePlan(plan)).toEqual([]);
  });

  it("逐项注入非法引用、同轨重叠、越界事件、先用后有源、多次重试", () => {
    const plan = buildPlan(defaultConfirmed("S0"));

    const unknown = validateUnknownStep(plan);
    expect(unknown.some((issue) => issue.message.includes("未知步骤"))).toBe(true);
    expect(unknown[0]?.scenarioId).toBe("S0");

    const overlap = mutateAndValidate(plan, (draft) => {
      const i1 = draft.visits.find((visit) => visit.stepId === "I1");
      const i2 = draft.visits.find((visit) => visit.stepId === "I2");
      if (i1 && i2) {
        i2.startMs = i1.startMs + 100;
      }
    });
    expect(overlap.some((issue) => issue.message.includes("同轨重叠"))).toBe(true);
    expect(issueText(overlap)).toContain("S0");

    const missingVisit = mutateAndValidate(plan, (draft) => {
      const event = draft.events[0];
      if (event) {
        event.visitKey = "NO-SUCH#1";
      }
    });
    expect(missingVisit.some((issue) => issue.message.includes("不存在的实例"))).toBe(true);

    const beforeSource = mutateAndValidate(plan, (draft: Plan) => {
      const cIndex = draft.events.findIndex(
        (event) => event.kind === "fact" && "factId" in event.payload && event.payload.factId === "C.delta",
      );
      const bIndex = draft.events.findIndex(
        (event) => event.kind === "fact" && "factId" in event.payload && event.payload.factId === "B.limit",
      );
      const c = draft.events[cIndex];
      const b = draft.events[bIndex];
      if (c && b && cIndex >= 0 && bIndex >= 0) {
        draft.events[bIndex] = c;
        draft.events[cIndex] = b;
      }
    });
    expect(beforeSource.some((issue) => issue.message.includes("先用后有源"))).toBe(true);
    expect(beforeSource.some((issue) => issue.stepId === "M3" || issue.scenarioId === "S0")).toBe(true);

    const retries = mutateAndValidate(plan, (draft) => {
      const t3 = draft.visits.find((visit) => visit.stepId === "T3");
      if (t3) {
        t3.attempt = 3;
      }
    });
    expect(retries.some((issue) => issue.message.includes("重试超过一次"))).toBe(true);
    expect(retries[0]?.scenarioId).toBe("S0");
    expect(retries.some((issue) => issue.stepId === "T3")).toBe(true);
  });
});
