import { describe, expect, it } from "vitest";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { project } from "../src/core/project";
import { assembleFrame } from "../src/player/frame";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import { factIds, frameAt } from "./helpers";

const plan = buildPlan(defaultConfirmed("S0"));

function snapshot(ms: number) {
  const frame = frameAt("S0", ms);
  return {
    facts: frame.facts,
    messages: frame.messages,
    active: frame.activeVisits.map((visit) => visit.key),
    claims: frame.claims.map((claim) => claim.id),
  };
}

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

  it("未发送与已发送 0ms 可区分，8/20 秒进入路由与双轨", () => {
    const ready = assembleFrame(createInitialState("S0"));
    expect(ready.status).toBe("ready");
    expect(ready.activeVisits).toHaveLength(0);
    const sent = assembleFrame(reducePlayer(createInitialState("S0"), { type: "send" }));
    expect(sent.playheadMs).toBe(0);
    expect(sent.activeVisits.some((visit) => visit.stepId === "I1")).toBe(true);
    const back0 = frameAt("S0", 0);
    expect(back0.status).toBe("paused");
    expect(back0.activeVisits.some((visit) => visit.stepId === "I1")).toBe(true);
    expect(frameAt("S0", 8000).activeVisits.some((visit) => visit.stepId === "P1")).toBe(true);
    const at20 = frameAt("S0", 20000);
    expect(at20.activeVisits.map((visit) => visit.stepId).sort()).toEqual(["R1", "T1"]);
    expect(at20.detail.stepId).toBe("T1");
  });

  it("31999 无 A，32000 有 A 且 R4 仍活动", () => {
    expect(factIds("S0", 31999)).not.toContain("A.status");
    const at32 = frameAt("S0", 32000);
    expect(at32.facts.some((fact) => fact.id === "A.status")).toBe(true);
    expect(at32.activeVisits.some((visit) => visit.stepId === "R4")).toBe(true);
    expect(at32.activeVisits.some((visit) => visit.stepId === "T4")).toBe(false);
    expect(at32.messages.some((message) => message.role === "assistant")).toBe(false);
  });

  it("35 秒只有 A，没有 B/C/回复；45 秒提交 B 并进入 M1", () => {
    const frame = frameAt("S0", 35000);
    expect(frame.facts.map((fact) => fact.id)).toContain("A.status");
    expect(frame.facts.map((fact) => fact.id)).not.toContain("B.limit");
    expect(frame.facts.map((fact) => fact.id)).not.toContain("C.delta");
    expect(frame.claims).toHaveLength(0);
    expect(factIds("S0", 44999)).not.toContain("B.limit");
    const at45 = frameAt("S0", 45000);
    expect(at45.facts.map((fact) => fact.id)).toContain("B.limit");
    expect(at45.activeVisits.some((visit) => visit.stepId === "M1")).toBe(true);
  });

  it("53 秒得到 C，56 进入 G1，78 进入 V1，82 秒前无员工结论", () => {
    expect(factIds("S0", 52999)).not.toContain("C.delta");
    expect(factIds("S0", 53000)).toContain("C.delta");
    expect(frameAt("S0", 56000).activeVisits.some((visit) => visit.stepId === "G1")).toBe(true);
    expect(frameAt("S0", 78000).activeVisits.some((visit) => visit.stepId === "V1")).toBe(true);
    expect(frameAt("S0", 81999).claims).toHaveLength(0);
    expect(frameAt("S0", 81999).messages.some((message) => message.role === "assistant")).toBe(false);
    expect(frameAt("S0", 82000).claims.map((claim) => claim.id)).toContain("claim-approved");
    expect(frameAt("S0", 82000).claims.map((claim) => claim.id)).not.toContain("claim-limit");
    expect(frameAt("S0", 85000).claims.map((claim) => claim.id)).toEqual(
      expect.arrayContaining(["claim-approved", "claim-limit", "claim-delta"]),
    );
  });

  it("同一毫秒顺播定位与回退投影一致，片尾无活动实例，进度在 0–1", () => {
    const forward = project(plan, 35000);
    const rewind = project(plan, 35000);
    expect(forward.facts).toEqual(rewind.facts);
    expect(forward.messages).toEqual(rewind.messages);
    expect(forward.activeVisitKeys).toEqual(rewind.activeVisitKeys);
    expect(snapshot(35000)).toEqual(snapshot(35000));
    let state = reducePlayer(createInitialState("S0"), { type: "send" });
    state = reducePlayer(state, { type: "pause" });
    state = reducePlayer(state, { type: "seek", atMs: 90000 });
    state = reducePlayer(state, { type: "seek", atMs: 35000 });
    const rewound = assembleFrame(state);
    const direct = frameAt("S0", 35000);
    expect(rewound.facts).toEqual(direct.facts);
    expect(rewound.messages).toEqual(direct.messages);
    expect(rewound.activeVisits.map((visit) => visit.key)).toEqual(direct.activeVisits.map((visit) => visit.key));
    expect(rewound.claims).toEqual(direct.claims);
    const end = frameAt("S0", 90000);
    expect(end.status).toBe("ended");
    expect(end.activeVisits).toHaveLength(0);
    expect(end.claims.length).toBeGreaterThan(0);
    for (const ms of [0, 8000, 20000, 31999, 32000, 35000, 45000, 53000, 56000, 78000, 82000, 90000]) {
      for (const visit of frameAt("S0", ms).visits) {
        expect(visit.localProgress).toBeGreaterThanOrEqual(0);
        expect(visit.localProgress).toBeLessThanOrEqual(1);
      }
      expect(frameAt("S0", ms).detail.localProgress).toBeGreaterThanOrEqual(0);
      expect(frameAt("S0", ms).detail.localProgress).toBeLessThanOrEqual(1);
    }
  });
});
