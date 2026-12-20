import { describe, expect, it } from "vitest";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { assembleFrame } from "../src/player/frame";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import { at } from "./helpers";

describe("Q08 控制器", () => {
  it("区分 ready、发送、回到 0ms、waiting、ended", () => {
    const ready = assembleFrame(createInitialState("S0"));
    expect(ready.status).toBe("ready");
    const sent = assembleFrame(reducePlayer(createInitialState("S0"), { type: "send" }));
    expect(sent.status).toBe("playing");
    expect(sent.playheadMs).toBe(0);
    const back0 = assembleFrame(at("S0", 0));
    expect(back0.status).toBe("paused");
    expect(back0.playheadMs).toBe(0);
    expect(assembleFrame(at("S1", 17000)).status).toBe("waiting");
    expect(assembleFrame(at("S0", 90000)).status).toBe("ended");
  });

  it("总览仅实际阶段起点、等待点和片尾；展开含所有在线实例起止且去重", () => {
    const s0 = buildPlan(defaultConfirmed("S0"));
    expect(s0.stageStops).toEqual([0, 8000, 20000, 45000, 56000, 78000, 90000]);
    const s1 = buildPlan(defaultConfirmed("S1"));
    expect(s1.stageStops).toContain(17000);
    expect(s0.stepStops).toEqual(expect.arrayContaining([31000, 32000, 36000]));
    expect(new Set(s0.stepStops).size).toBe(s0.stepStops.length);
    for (const visit of s0.visits) {
      expect(s0.stepStops).toContain(visit.startMs);
      expect(s0.stepStops).toContain(visit.endMs);
    }
    let overview = at("S0", 0);
    overview = reducePlayer(overview, { type: "step", direction: 1 });
    expect(overview.playheadMs).toBe(8000);
    overview = reducePlayer(overview, { type: "step", direction: -1 });
    expect(overview.playheadMs).toBe(0);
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

  it("其他可达实例跳起点，不可达只解释", () => {
    let state = at("S0", 32000);
    state = reducePlayer(state, { type: "selectNode", stepId: "T4" });
    expect(state.playheadMs).toBe(30000);
    expect(state.focusVisitKey).toBe("T4#1");
    const waiting = at("S1", 17000);
    const blocked = reducePlayer(waiting, { type: "selectNode", stepId: "T1" });
    expect(blocked.playheadMs).toBe(17000);
    expect(assembleFrame(blocked).detail.blockedReason).toBeTruthy();
    const s2 = at("S2", 20000);
    const skipped = reducePlayer(s2, { type: "selectNode", stepId: "R1" });
    expect(assembleFrame(skipped).detail.blockedReason).toBeTruthy();
    expect(skipped.playheadMs).toBe(20000);
  });

  it("关闭证据不改变位置；关闭查看恢复暂停、等待或片尾", () => {
    let paused = at("S0", 35000);
    paused = reducePlayer(paused, { type: "openOffline", stepId: "K1" });
    expect(assembleFrame(paused).inspection?.mode).toBe("offline");
    paused = reducePlayer(paused, { type: "closeInspection" });
    expect(paused.status).toBe("paused");
    expect(paused.playheadMs).toBe(35000);

    let waiting = at("S1", 17000);
    waiting = reducePlayer(waiting, { type: "openOffline" });
    waiting = reducePlayer(waiting, { type: "closeInspection" });
    expect(waiting.status).toBe("waiting");
    expect(waiting.playheadMs).toBe(17000);

    let ended = at("S0", 90000);
    ended = reducePlayer(ended, { type: "selectClaim", claimId: "claim-delta" });
    expect(assembleFrame(ended).evidence?.claimId).toBe("claim-delta");
    const ms = ended.playheadMs;
    ended = reducePlayer(ended, { type: "closeEvidence" });
    expect(ended.playheadMs).toBe(ms);
    expect(assembleFrame(ended).evidence).toBeNull();
    expect(ended.status).toBe("ended");
  });

  it("ready 不能单步启动", () => {
    const state = reducePlayer(createInitialState("S0"), { type: "step", direction: 1 });
    expect(state.status).toBe("ready");
  });
});
