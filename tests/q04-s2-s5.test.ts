import { describe, expect, it } from "vitest";
import { FIXTURES } from "../src/content/fixtures";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { project } from "../src/core/project";
import { frameAt } from "./helpers";

describe("Q04 S2 / S5 隔离", () => {
  it("S2 配置与投影均无同事记录", () => {
    expect(FIXTURES.S2.colleagueRecord).toBeNull();
    const plan = buildPlan(defaultConfirmed("S2"));
    expect(plan.visits.map((visit) => visit.stepId)).toEqual([
      "I1",
      "I2",
      "I3",
      "P1",
      "P2",
      "P3",
      "P4",
      "T1",
      "T2",
      "M1",
      "V2",
    ]);
    const end = frameAt("S2", plan.durationMs);
    const blob = JSON.stringify(end);
    expect(blob).not.toContain("同事记录");
    expect(end.facts).toHaveLength(0);
    expect(end.claims).toHaveLength(0);
    expect(end.messages.some((message) => JSON.stringify(message).includes("只能查询本人"))).toBe(
      true,
    );
  });

  it("S5 错值只在拦截后的教学对照出现", () => {
    const plan = buildPlan(defaultConfirmed("S5"));
    const v1 = plan.visits.find((visit) => visit.stepId === "V1");
    expect(v1).toBeTruthy();
    const intercept = plan.events.find((event) => event.kind === "verify_block");
    expect(intercept).toBeTruthy();
    const e = intercept?.atMs ?? 0;
    const before = project(plan, e - 1);
    const at = project(plan, e);
    const delivered = frameAt("S5", (v1?.endMs ?? 0) + 1);
    const rewind = project(plan, e - 1);
    expect(before.teachingCompare).toBeNull();
    expect(JSON.stringify(before.messages)).not.toContain("500");
    expect(at.teachingCompare?.wrongValue).toBe("500");
    expect(at.teachingCompare?.label).toBe("已拦截");
    expect(JSON.stringify(delivered.messages)).not.toContain("500");
    expect(JSON.stringify(delivered.claims)).not.toContain("500");
    expect(delivered.messages.some((message) => JSON.stringify(message).includes("50 元"))).toBe(
      true,
    );
    expect(rewind.teachingCompare).toBeNull();
  });
});
