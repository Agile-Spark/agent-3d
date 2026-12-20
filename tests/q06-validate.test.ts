import { describe, expect, it } from "vitest";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { mutateAndValidate, validateAll, validatePlan } from "../src/core/validate";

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
});
