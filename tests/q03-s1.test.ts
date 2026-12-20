import { describe, expect, it } from "vitest";
import { buildPlan, defaultConfirmed } from "../src/core/plan";
import { assembleFrame } from "../src/player/frame";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import { at } from "./helpers";

describe("Q03 S1 等待与撤销", () => {
  it("补充前后 waitPoint 相同，未确认不能越界", () => {
    const before = buildPlan(defaultConfirmed("S1"));
    const after = buildPlan({ scenarioId: "S1", supplementedApplicationId: "TR-042" });
    expect(before.waitPoint?.atMs).toBe(17000);
    expect(after.waitPoint?.atMs).toBe(17000);
    expect(before.durationMs).toBe(17000);
    let state = at("S1", 17000);
    expect(assembleFrame(state).status).toBe("waiting");
    state = reducePlayer(state, { type: "seek", atMs: 20000 });
    expect(state.playheadMs).toBe(17000);
    state = reducePlayer(state, { type: "step", direction: 1 });
    expect(state.playheadMs).toBe(17000);
    state = reducePlayer(state, { type: "resume" });
    expect(state.status).toBe("waiting");
  });

  it("补充后可继续，退至 w 保留，退至 w-1 撤销", () => {
    let state = at("S1", 17000);
    state = reducePlayer(state, { type: "supplement" });
    expect(state.confirmed.supplementedApplicationId).toBe("TR-042");
    const frame = assembleFrame(state);
    expect(frame.messages.filter((message) => message.id === "assistant-prompt")).toHaveLength(1);
    expect(frame.messages.filter((message) => message.id === "user-supplement")).toHaveLength(1);
    state = reducePlayer(state, { type: "pause" });
    state = reducePlayer(state, { type: "seek", atMs: 17000 });
    expect(state.confirmed.supplementedApplicationId).toBe("TR-042");
    state = reducePlayer(state, { type: "seek", atMs: 16999 });
    expect(state.confirmed.supplementedApplicationId).toBeNull();
    expect(assembleFrame(state).messages.some((message) => message.id === "user-supplement")).toBe(
      false,
    );
    state = reducePlayer(state, { type: "seek", atMs: 17000 });
    expect(assembleFrame(state).status).toBe("waiting");
  });

  it("首屏与已发送 0ms 可区分", () => {
    const ready = assembleFrame(createInitialState("S1"));
    const sent = assembleFrame(reducePlayer(createInitialState("S1"), { type: "send" }));
    expect(ready.status).toBe("ready");
    expect(ready.activeVisits).toHaveLength(0);
    expect(sent.status).toBe("playing");
    expect(sent.activeVisits.some((visit) => visit.stepId === "I1")).toBe(true);
  });
});
