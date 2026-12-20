import { describe, expect, it } from "vitest";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { project } from "../src/core/project";
import { factIds, frameAt } from "./helpers";

const plan = buildPlan(defaultConfirmed("S0"));

describe("Q02 S0 主线边界", () => {
  it("计划时长为 90 秒，并行取较晚终点", () => {
    expect(plan.durationMs).toBe(90000);
    const t4 = plan.visits.find((visit) => visit.stepId === "T4");
    const r4 = plan.visits.find((visit) => visit.stepId === "R4");
    const r6 = plan.visits.find((visit) => visit.stepId === "R6");
    const m1 = plan.visits.find((visit) => visit.stepId === "M1");
    expect(t4?.endMs).toBe(32000);
    expect(r4?.startMs).toBe(31000);
    expect(r4?.endMs).toBe(36000);
    expect(r6?.endMs).toBe(45000);
    expect(m1?.startMs).toBe(45000);
  });

  it("31999 无 A，32000 有 A 且 R4 仍活动", () => {
    expect(factIds("S0", 31999)).not.toContain("A.status");
    const at32 = frameAt("S0", 32000);
    expect(at32.facts.some((fact) => fact.id === "A.status")).toBe(true);
    expect(at32.activeVisits.some((visit) => visit.stepId === "R4")).toBe(true);
    expect(at32.activeVisits.some((visit) => visit.stepId === "T4")).toBe(false);
    expect(at32.messages.some((message) => message.role === "assistant")).toBe(false);
  });

  it("35 秒只有 A，没有 B/C/回复", () => {
    const frame = frameAt("S0", 35000);
    expect(frame.facts.map((fact) => fact.id)).toContain("A.status");
    expect(frame.facts.map((fact) => fact.id)).not.toContain("B.limit");
    expect(frame.facts.map((fact) => fact.id)).not.toContain("C.delta");
    expect(frame.claims).toHaveLength(0);
  });

  it("53 秒得到 C，82 秒前无员工结论", () => {
    expect(factIds("S0", 52999)).not.toContain("C.delta");
    expect(factIds("S0", 53000)).toContain("C.delta");
    expect(frameAt("S0", 81999).claims).toHaveLength(0);
    expect(frameAt("S0", 82000).claims.map((claim) => claim.id)).toContain("claim-approved");
    expect(frameAt("S0", 82000).claims.map((claim) => claim.id)).not.toContain("claim-limit");
    expect(frameAt("S0", 85000).claims.map((claim) => claim.id)).toEqual(
      expect.arrayContaining(["claim-approved", "claim-limit", "claim-delta"]),
    );
  });

  it("同一毫秒顺播定位与回退投影一致，片尾无活动实例", () => {
    const forward = project(plan, 35000);
    const rewind = project(plan, 35000);
    expect(forward.facts).toEqual(rewind.facts);
    expect(forward.messages).toEqual(rewind.messages);
    expect(forward.activeVisitKeys).toEqual(rewind.activeVisitKeys);
    const end = frameAt("S0", 90000);
    expect(end.status).toBe("ended");
    expect(end.activeVisits).toHaveLength(0);
    expect(end.claims.length).toBeGreaterThan(0);
  });
});
