import { describe, expect, it } from "vitest";
import { settlePlayhead } from "../src/player/clock";
import { createInitialState, reducePlayer } from "../src/player/reducer";

describe("Q07 时钟", () => {
  it("交替 0.5×、1×、2× 各走 2 秒墙钟累计 7 秒主线", () => {
    let playhead = 0;
    playhead = settlePlayhead({ nowMs: 0, playheadMs: playhead, rate: 0.5 }, 2000, 90000);
    playhead = settlePlayhead({ nowMs: 2000, playheadMs: playhead, rate: 1 }, 4000, 90000);
    playhead = settlePlayhead({ nowMs: 4000, playheadMs: playhead, rate: 2 }, 6000, 90000);
    expect(playhead).toBe(7000);
  });

  it("暂停和隐藏后时钟不推进，旧运行回调无效", () => {
    let state = reducePlayer(createInitialState("S0"), { type: "send" });
    const firstRun = state.runId;
    state = reducePlayer(state, { type: "tick", nowMs: 1000, runId: firstRun });
    state = reducePlayer(state, { type: "tick", nowMs: 2000, runId: firstRun });
    expect(state.playheadMs).toBe(1000);
    state = reducePlayer(state, { type: "pause" });
    const pausedAt = state.playheadMs;
    state = reducePlayer(state, { type: "tick", nowMs: 8000, runId: firstRun });
    expect(state.playheadMs).toBe(pausedAt);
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
    state = reducePlayer(state, { type: "tick", nowMs: 1500, runId });
    expect(state.playheadMs).toBe(1500);
    state = reducePlayer(state, { type: "hidePage" });
    expect(state.status).toBe("paused");
    const hiddenAt = state.playheadMs;
    state = reducePlayer(state, { type: "tick", nowMs: 9000, runId });
    expect(state.playheadMs).toBe(hiddenAt);
    expect(state.status).toBe("paused");
    state = reducePlayer(state, { type: "resume" });
    expect(state.status).toBe("playing");
    state = reducePlayer(state, { type: "tick", nowMs: 10000, runId });
    state = reducePlayer(state, { type: "tick", nowMs: 11000, runId });
    expect(state.playheadMs).toBe(hiddenAt + 1000);
  });

  it("换情景后旧回调不改变新运行", () => {
    let state = reducePlayer(createInitialState("S0"), { type: "send" });
    const firstRun = state.runId;
    state = reducePlayer(state, { type: "tick", nowMs: 0, runId: firstRun });
    state = reducePlayer(state, { type: "tick", nowMs: 2000, runId: firstRun });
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
