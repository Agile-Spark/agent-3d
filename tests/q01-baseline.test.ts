import { describe, expect, it } from "vitest";
import { ONLINE_STEP_IDS, OFFLINE_STEP_IDS, STEPS } from "../src/content/steps";
import { SCENARIO_CARDS } from "../src/content/public";
import { FIXTURES } from "../src/content/fixtures";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { assembleFrame } from "../src/player/frame";
import { createInitialState } from "../src/player/reducer";
import { frameAt } from "./helpers";

const PREFIX = ["I1", "I2", "I3", "P1", "P2"] as const;

const EXPECTED_STEPS: Record<string, readonly string[]> = {
  S0: [...PREFIX, "P3", "P4", "T1", "T2", "T3", "T4", "R1", "R2", "R3", "R4", "R5", "R6", "M1", "M2", "M3", "M4", "G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "V1", "V2", "V3"],
  S1_WAIT: [...PREFIX, "P3"],
  S1_GO: [...PREFIX, "P3", "P3", "P4", "T1", "T2", "T3", "T4", "M1", "M4", "G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "V1", "V2", "V3"],
  S2: [...PREFIX, "P3", "P4", "T1", "T2", "M1", "V2"],
  S3: [...PREFIX, "P3", "P4", "T1", "T2", "T3", "T4", "R1", "R2", "R3", "R4", "R5", "R6", "R1", "R2", "R3", "R4", "R5", "R6", "M1", "M4", "G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "V1", "V2", "V3"],
  S4: [...PREFIX, "P3", "P4", "T1", "T2", "T3", "T3", "R1", "R2", "R3", "R4", "R5", "R6", "M1", "M2", "M3", "M4", "G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "V1", "V2", "V3"],
  S5: [...PREFIX, "P3", "P4", "T1", "T2", "T3", "T4", "R1", "R2", "R3", "R4", "R5", "R6", "M1", "M2", "M3", "M4", "G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "V1", "V2", "V3"],
};

describe("Q01 独立基准", () => {
  it("列出 32 个在线步骤、5 个离线步骤和步骤目录字段", () => {
    expect(ONLINE_STEP_IDS).toHaveLength(32);
    expect(OFFLINE_STEP_IDS).toHaveLength(5);
    expect([...ONLINE_STEP_IDS]).toEqual([
      "I1", "I2", "I3", "P1", "P2", "P3", "P4",
      "T1", "T2", "T3", "T4",
      "R1", "R2", "R3", "R4", "R5", "R6",
      "M1", "M2", "M3", "M4",
      "G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8",
      "V1", "V2", "V3",
    ]);
    expect(STEPS.I1.durationMs).toBe(3000);
    expect(STEPS.T4.durationMs).toBe(2000);
    expect(STEPS.V3.durationMs).toBe(2000);
    for (const id of ONLINE_STEP_IDS) {
      expect(STEPS[id].input.length).toBeGreaterThan(0);
      expect(STEPS[id].action.length).toBeGreaterThan(0);
      expect(STEPS[id].output.length).toBeGreaterThan(0);
      expect(STEPS[id].destination.length).toBeGreaterThan(0);
    }
  });

  it("六个预设情景", () => {
    expect(SCENARIO_CARDS.map((card) => card.id)).toEqual(["S0", "S1", "S2", "S3", "S4", "S5"]);
  });

  it("按六情景表列出各路径实例顺序", () => {
    expect(buildPlan(defaultConfirmed("S0")).visits.map((visit) => visit.stepId)).toEqual([...EXPECTED_STEPS.S0]);
    expect(buildPlan(defaultConfirmed("S1")).visits.map((visit) => visit.stepId)).toEqual([...EXPECTED_STEPS.S1_WAIT]);
    expect(
      buildPlan({ scenarioId: "S1", supplementedApplicationId: "TR-042" }).visits.map((visit) => visit.stepId),
    ).toEqual([...EXPECTED_STEPS.S1_GO]);
    expect(buildPlan(defaultConfirmed("S2")).visits.map((visit) => visit.stepId)).toEqual([...EXPECTED_STEPS.S2]);
    expect(buildPlan(defaultConfirmed("S3")).visits.map((visit) => visit.stepId)).toEqual([...EXPECTED_STEPS.S3]);
    expect(buildPlan(defaultConfirmed("S4")).visits.map((visit) => visit.stepId)).toEqual([...EXPECTED_STEPS.S4]);
    expect(buildPlan(defaultConfirmed("S5")).visits.map((visit) => visit.stepId)).toEqual([...EXPECTED_STEPS.S5]);
  });

  it("事件边界：终点提交合法，活动区间左闭右开", () => {
    const plan = buildPlan(defaultConfirmed("S0"));
    const t4 = plan.visits.find((visit) => visit.stepId === "T4");
    const a = plan.events.find(
      (event) => event.kind === "fact" && "factId" in event.payload && event.payload.factId === "A.status",
    );
    expect(t4?.endMs).toBe(32000);
    expect(a?.atMs).toBe(32000);
    expect(a && t4 && a.atMs >= t4.startMs && a.atMs <= t4.endMs).toBe(true);
    expect(frameAt("S0", 31999).facts.map((fact) => fact.id)).not.toContain("A.status");
    expect(frameAt("S0", 32000).facts.map((fact) => fact.id)).toContain("A.status");
    expect(frameAt("S0", 32000).activeVisits.some((visit) => visit.stepId === "T4")).toBe(false);
  });

  it("可见与禁显字段：首屏无答案，S2 无同事记录，S5 错值不进对话", () => {
    const ready = assembleFrame(createInitialState("S0"));
    expect(ready.status).toBe("ready");
    expect(ready.messages).toHaveLength(0);
    expect(ready.facts).toHaveLength(0);
    expect(ready.claims).toHaveLength(0);
    expect(FIXTURES.S2.colleagueRecord).toBeNull();
    const s2 = frameAt("S2", buildPlan(defaultConfirmed("S2")).durationMs);
    expect(JSON.stringify(s2)).not.toContain("同事记录");
    expect(s2.facts).toHaveLength(0);
    const s5end = frameAt("S5", 90000);
    expect(JSON.stringify(s5end.messages)).not.toContain("500");
    expect(JSON.stringify(s5end.claims)).not.toContain("500");
    expect(s5end.teachingCompare?.wrongValue).toBe("500");
  });

  it("核对 S0 时间点表与六情景终态要点", () => {
    expect(frameAt("S0", 0).activeVisits.some((visit) => visit.stepId === "I1")).toBe(true);
    expect(frameAt("S0", 8000).activeVisits.some((visit) => visit.stepId === "P1")).toBe(true);
    expect(frameAt("S0", 20000).activeVisits.map((visit) => visit.stepId).sort()).toEqual(["R1", "T1"]);
    expect(frameAt("S0", 45000).facts.map((fact) => fact.id)).toContain("B.limit");
    expect(frameAt("S0", 56000).activeVisits.some((visit) => visit.stepId === "G1")).toBe(true);
    expect(frameAt("S0", 78000).activeVisits.some((visit) => visit.stepId === "V1")).toBe(true);
    expect(frameAt("S0", 82000).claims.map((claim) => claim.id)).toContain("claim-approved");
    expect(JSON.stringify(frameAt("S0", 90000).messages)).toContain("已通过");
    expect(JSON.stringify(frameAt("S0", 90000).messages)).toContain("600");
    expect(JSON.stringify(frameAt("S0", 90000).messages)).toContain("50");
    expect(JSON.stringify(frameAt("S0", 90000).messages)).not.toContain("不能报销");
  });
});
