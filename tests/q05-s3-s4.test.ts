import { describe, expect, it } from "vitest";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { frameAt } from "./helpers";

describe("Q05 S3 / S4 重试与部分答复", () => {
  it("S3 两轮检索、工具一次，109 秒结束", () => {
    const plan = buildPlan(defaultConfirmed("S3"));
    expect(plan.visits.filter((visit) => visit.stepId === "R1")).toHaveLength(2);
    expect(plan.visits.filter((visit) => visit.stepId === "T3")).toHaveLength(1);
    expect(plan.visits.some((visit) => visit.stepId === "M2" || visit.stepId === "M3")).toBe(false);
    const merge = plan.visits.find((visit) => visit.stepId === "M1");
    expect(merge?.startMs).toBe(70000);
    expect(plan.durationMs).toBe(109000);
    const end = frameAt("S3", 109000);
    expect(end.facts.map((fact) => fact.id)).toContain("A.status");
    expect(end.facts.map((fact) => fact.id)).not.toContain("B.limit");
    expect(end.facts.map((fact) => fact.id)).not.toContain("C.delta");
    expect(JSON.stringify(end.messages)).toContain("未找到适用的上海住宿标准");
    expect(JSON.stringify(end.messages.filter((message) => message.role === "assistant"))).not.toContain("600");
    expect(end.facts.some((fact) => fact.value.includes("600") || fact.value.includes("50"))).toBe(false);
    expect(end.claims.some((claim) => claim.label.includes("600") || claim.label.includes("50"))).toBe(false);
  });

  it("S4 只有 T3 两次，35 秒工具失败、45 秒汇合、90 秒结束", () => {
    const plan = buildPlan(defaultConfirmed("S4"));
    expect(plan.visits.filter((visit) => visit.stepId === "T3")).toHaveLength(2);
    expect(plan.visits.some((visit) => visit.stepId === "T4")).toBe(false);
    const t3b = plan.visits.find((visit) => visit.key === "T3#2");
    const merge = plan.visits.find((visit) => visit.stepId === "M1");
    expect(t3b?.endMs).toBe(35000);
    expect(merge?.startMs).toBe(45000);
    expect(plan.durationMs).toBe(90000);
    const at35 = frameAt("S4", 35000);
    expect(at35.activeVisits.some((visit) => visit.stepId === "R4")).toBe(true);
    expect(at35.facts.map((fact) => fact.id)).not.toContain("A.status");
    const end = frameAt("S4", 90000);
    expect(end.facts.map((fact) => fact.id)).toContain("B.limit");
    expect(end.facts.map((fact) => fact.id)).toContain("C.delta");
    expect(JSON.stringify(end.messages)).toContain("暂时无法确认审批状态");
    expect(JSON.stringify(end.messages)).not.toContain("未通过");
  });
});
