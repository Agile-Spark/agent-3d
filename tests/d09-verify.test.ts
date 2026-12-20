import { describe, expect, it } from "vitest";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { project, verifyDraft } from "../src/core/project";
import { MERGE_SAMPLES, evaluateMerge } from "../src/core/project/merge";
import { canStartOrchestration, selectedLanes } from "../src/core/intake";
import { frameAt } from "./helpers";

describe("D09 运行时 V1 逐字段核验", () => {
  it("S0 在 82 秒运行时核验通过", () => {
    const frame = frameAt("S0", 82000);
    const result = verifyDraft(frame.draft, frame.facts);
    expect(frame.draft?.status).toBe("passed");
    expect(result.passed).toBe(true);
    expect(result.checks.every((item) => item.ok)).toBe(true);
  });

  it("S5 拦截由字段与事实不一致触发，错值不进投影事实", () => {
    const plan = buildPlan(defaultConfirmed("S5"));
    const intercept = plan.events.find((event) => event.kind === "verify_block");
    const e = intercept?.atMs ?? 0;
    const at = project(plan, e);
    const result = verifyDraft(at.draft, at.facts);
    expect(result.passed).toBe(false);
    expect(at.draft?.status).toBe("blocked");
    expect(at.teachingCompare?.wrongValue).toBe("500");
    expect(at.facts.some((fact) => fact.value.includes("500"))).toBe(false);
  });

  it("缺来源、单位不符、不完整草稿均拦截", () => {
    const facts = frameAt("S0", 82000).facts;
    expect(
      verifyDraft(
        { complete: true, status: "pending", fields: [{ name: "差额", value: "50 元/晚", source: "" }] },
        facts,
      ).passed,
    ).toBe(false);
    expect(
      verifyDraft(
        { complete: true, status: "pending", fields: [{ name: "差额", value: "50 元", source: "C.delta" }] },
        facts,
      ).passed,
    ).toBe(false);
    expect(
      verifyDraft(
        {
          complete: false,
          status: "pending",
          fields: [{ name: "申请状态", value: "已通过", source: "A.status" }],
        },
        facts,
      ).passed,
    ).toBe(false);
  });
});

describe("D10/Q12 样例与入口规则", () => {
  it("空白不启动编排，仅检索样例不等工具", () => {
    expect(canStartOrchestration("   ")).toBe(false);
    expect(canStartOrchestration("我的出差申请批了吗？")).toBe(true);
    expect(selectedLanes({ hasApplicationId: false, needsPolicy: true })).toEqual({
      tool: false,
      retrieval: true,
    });
  });

  it("汇合样例区分正常、缺值、零值、相等和口径不一致", () => {
    expect(evaluateMerge(MERGE_SAMPLES.normal).delta).toBe(50);
    expect(evaluateMerge(MERGE_SAMPLES.missingLimit).delta).toBeNull();
    expect(evaluateMerge(MERGE_SAMPLES.missingLimit).missing).toBe(true);
    expect(evaluateMerge(MERGE_SAMPLES.zeroLimit).delta).toBe(650);
    expect(evaluateMerge(MERGE_SAMPLES.equal).overLimit).toBe(false);
    expect(evaluateMerge(MERGE_SAMPLES.cityMismatch).comparable).toBe(false);
    expect(evaluateMerge(MERGE_SAMPLES.unitMismatch).delta).toBeNull();
  });
});
