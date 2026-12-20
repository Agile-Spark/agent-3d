import { describe, expect, it } from "vitest";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { assembleFrame } from "../src/player/frame";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import { at } from "./helpers";

describe("Q08 控制器", () => {
  it("展开停点包含 31、32、36 秒且去重", () => {
    const plan = buildPlan(defaultConfirmed("S0"));
    expect(plan.stepStops).toEqual(expect.arrayContaining([31000, 32000, 36000]));
    expect(new Set(plan.stepStops).size).toBe(plan.stepStops.length);
  });

  it("活动换焦不跳时，结束后无活动实例", () => {
    let state = at("S0", 32000);
    state = reducePlayer(state, { type: "setExpanded", expanded: true });
    const before = state.playheadMs;
    state = reducePlayer(state, { type: "selectNode", stepId: "R4" });
    expect(state.playheadMs).toBe(before);
    expect(state.focusVisitKey).toBe("R4#1");
    const end = assembleFrame(at("S0", 90000));
    expect(end.status).toBe("ended");
    expect(end.activeVisits).toHaveLength(0);
  });

  it("关闭证据不改变位置", () => {
    let state = at("S0", 90000);
    state = reducePlayer(state, { type: "selectClaim", claimId: "claim-delta" });
    expect(assembleFrame(state).evidence?.claimId).toBe("claim-delta");
    const ms = state.playheadMs;
    state = reducePlayer(state, { type: "closeEvidence" });
    expect(state.playheadMs).toBe(ms);
    expect(assembleFrame(state).evidence).toBeNull();
  });

  it("ready 不能单步启动", () => {
    const state = reducePlayer(createInitialState("S0"), { type: "step", direction: 1 });
    expect(state.status).toBe("ready");
  });
});
