import { describe, expect, it } from "vitest";
import { STOP_DWELL_MS } from "../src/player/clock";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import { buildPlan, defaultConfirmed } from "../src/core/plan";

describe("Q07 时钟", () => {
  it("固定间隔为 1.5 秒，停留未满不进入下一停点", () => {
    expect(STOP_DWELL_MS).toBe(1500);
    const s0 = buildPlan(defaultConfirmed("S0"));
    let state = reducePlayer(createInitialState("S0"), { type: "send" });
    const runId = state.runId;
    state = reducePlayer(state, { type: "tick", nowMs: 0, runId });
    state = reducePlayer(state, { type: "tick", nowMs: 1499, runId });
    expect(state.playheadMs).toBe(0);
    state = reducePlayer(state, { type: "tick", nowMs: 1500, runId });
    expect(state.playheadMs).toBe(s0.stepStops[1]);
  });

  it("暂停和隐藏后停留计时不推进，旧运行回调无效", () => {
    let state = reducePlayer(createInitialState("S0"), { type: "send" });
    const firstRun = state.runId;
    state = reducePlayer(state, { type: "tick", nowMs: 0, runId: firstRun });
    state = reducePlayer(state, { type: "tick", nowMs: 800, runId: firstRun });
    expect(state.playheadMs).toBe(0);
    expect(state.dwellElapsedMs).toBe(800);
    state = reducePlayer(state, { type: "pause" });
    const pausedAt = state.playheadMs;
    const pausedDwell = state.dwellElapsedMs;
    state = reducePlayer(state, { type: "tick", nowMs: 8000, runId: firstRun });
    expect(state.playheadMs).toBe(pausedAt);
    expect(state.dwellElapsedMs).toBe(pausedDwell);
    state = reducePlayer(state, { type: "replay" });
    const secondRun = state.runId;
    expect(secondRun).not.toBe(firstRun);
    state = reducePlayer(state, { type: "tick", nowMs: 9000, runId: firstRun });
    expect(state.playheadMs).toBe(0);
    state = reducePlayer(state, { type: "hidePage" });
    expect(state.status).toBe("paused");
  });

  it("隐藏后返回须手动继续，暂停态拒绝推进", () => {
    let state = reducePlayer(createInitialState("S0"), { type: "send" });
    const runId = state.runId;
    state = reducePlayer(state, { type: "tick", nowMs: 0, runId });
    state = reducePlayer(state, { type: "tick", nowMs: 700, runId });
    expect(state.playheadMs).toBe(0);
    state = reducePlayer(state, { type: "hidePage" });
    expect(state.status).toBe("paused");
    const hiddenAt = state.playheadMs;
    state = reducePlayer(state, { type: "tick", nowMs: 9000, runId });
    expect(state.playheadMs).toBe(hiddenAt);
    expect(state.status).toBe("paused");
    state = reducePlayer(state, { type: "resume" });
    expect(state.status).toBe("playing");
    state = reducePlayer(state, { type: "tick", nowMs: 10000, runId });
    state = reducePlayer(state, { type: "tick", nowMs: 10700, runId });
    expect(state.playheadMs).toBe(hiddenAt);
    state = reducePlayer(state, { type: "tick", nowMs: 11500, runId });
    expect(state.playheadMs).toBeGreaterThan(hiddenAt);
  });

  it("换情景后旧回调不改变新运行", () => {
    let state = reducePlayer(createInitialState("S0"), { type: "send" });
    const firstRun = state.runId;
    state = reducePlayer(state, { type: "tick", nowMs: 0, runId: firstRun });
    state = reducePlayer(state, { type: "tick", nowMs: 1500, runId: firstRun });
    state = reducePlayer(state, { type: "selectScenario", scenarioId: "S2" });
    const nextRun = state.runId;
    expect(nextRun).not.toBe(firstRun);
    state = reducePlayer(state, { type: "send" });
    const sentRun = state.runId;
    state = reducePlayer(state, { type: "tick", nowMs: 8000, runId: firstRun });
    expect(state.playheadMs).toBe(0);
    expect(state.runId).toBe(sentRun);
  });
});
