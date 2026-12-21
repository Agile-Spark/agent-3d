import { describe, expect, it } from "vitest";
import { assembleFrame } from "../src/player/frame";
import { reducePlayer } from "../src/player/reducer";
import { mapFlowEdges } from "../src/ui/flowMap";
import { at, frameAt } from "./helpers";

function taken(frame: ReturnType<typeof frameAt>, id: string): boolean {
  return Boolean(mapFlowEdges(frame).find((edge) => edge.id === id)?.data.taken);
}

function rewoundTo(scenarioId: "S3", fromMs: number, toMs: number) {
  let state = at(scenarioId, fromMs);
  while (assembleFrame(state).playheadMs > toMs) {
    state = reducePlayer(state, { type: "step", direction: -1 });
  }
  return assembleFrame(state);
}

describe("T19 S3 重检边与汇合边", () => {
  it("S3 首轮 R6 重检边保持灰色，第二次 R1 后已走，第二次 R6 与结束不得回灰", () => {
    const firstR6 = frameAt("S3", 40000);
    expect(firstR6.activeVisits.some((visit) => visit.stepId === "R6" && visit.attempt === 1)).toBe(true);
    expect(taken(firstR6, "R6-R1")).toBe(false);
    expect(taken(firstR6, "R6-M1")).toBe(false);

    const secondR1 = frameAt("S3", 45000);
    expect(secondR1.activeVisits.some((visit) => visit.stepId === "R1" && visit.attempt === 2)).toBe(true);
    expect(taken(secondR1, "R6-R1")).toBe(true);
    expect(taken(secondR1, "R6-M1")).toBe(false);

    const secondR6 = frameAt("S3", 65000);
    expect(secondR6.activeVisits.some((visit) => visit.stepId === "R6" && visit.attempt === 2)).toBe(true);
    expect(taken(secondR6, "R6-R1")).toBe(true);
    expect(taken(secondR6, "R6-M1")).toBe(false);

    const merge = frameAt("S3", 70000);
    expect(merge.activeVisits.some((visit) => visit.stepId === "M1")).toBe(true);
    expect(taken(merge, "R6-R1")).toBe(true);
    expect(taken(merge, "R6-M1")).toBe(true);

    const ended = frameAt("S3", 109000);
    expect(ended.status).toBe("ended");
    expect(taken(ended, "R6-R1")).toBe(true);
    expect(taken(ended, "R6-M1")).toBe(true);
  });

  it("回退到同一停点时重检边与汇合边投影一致", () => {
    const secondR6 = rewoundTo("S3", 109000, 65000);
    expect(secondR6.playheadMs).toBe(65000);
    expect(taken(secondR6, "R6-R1")).toBe(true);
    expect(taken(secondR6, "R6-M1")).toBe(false);

    const secondR1 = rewoundTo("S3", 65000, 45000);
    expect(secondR1.playheadMs).toBe(45000);
    expect(taken(secondR1, "R6-R1")).toBe(true);
    expect(taken(secondR1, "R6-M1")).toBe(false);

    const firstR6 = rewoundTo("S3", 45000, 40000);
    expect(firstR6.playheadMs).toBe(40000);
    expect(taken(firstR6, "R6-R1")).toBe(false);
    expect(taken(firstR6, "R6-M1")).toBe(false);
  });

  it("已修好的 S0 未选支线、S2 短路、S4 重试和 S1 单路不回退", () => {
    const s0 = frameAt("S0", 90000);
    expect(taken(s0, "T2-M1")).toBe(false);
    expect(taken(s0, "T3-M1")).toBe(false);
    expect(taken(s0, "R6-R1")).toBe(false);
    expect(taken(s0, "M1-V2")).toBe(false);
    expect(taken(s0, "M1-M4")).toBe(false);
    expect(taken(s0, "T4-M1")).toBe(true);
    expect(taken(s0, "R6-M1")).toBe(true);
    expect(taken(s0, "M1-M2")).toBe(true);

    const s2 = frameAt("S2", 33000);
    expect(taken(s2, "T2-M1")).toBe(true);
    expect(taken(s2, "M1-V2")).toBe(true);
    expect(taken(s2, "M1-M2")).toBe(false);

    const s4Retry = frameAt("S4", 30000);
    expect(s4Retry.activeVisits.some((visit) => visit.stepId === "T3" && visit.attempt === 2)).toBe(true);
    expect(taken(s4Retry, "T3-T3")).toBe(true);
    expect(taken(s4Retry, "T3-M1")).toBe(false);

    const s1Wait = frameAt("S1", 17000);
    expect(taken(s1Wait, "P4-T1")).toBe(false);
    expect(taken(s1Wait, "P4-R1")).toBe(false);
  });
});
