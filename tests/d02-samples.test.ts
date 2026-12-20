import { describe, expect, it } from "vitest";
import {
  sampleReadyFrame,
  sampleS0At32s,
  sampleS0Ended,
  sampleS1Waiting,
} from "../src/content/samples";

describe("D02 对接样例", () => {
  it("首屏样例只有问题与提示，不含事实和答复", () => {
    const frame = sampleReadyFrame();
    expect(frame.status).toBe("ready");
    expect(frame.messages).toHaveLength(0);
    expect(frame.facts).toHaveLength(0);
    expect(frame.claims).toHaveLength(0);
    expect(frame.question.length).toBeGreaterThan(0);
    expect(frame.draft).toBeNull();
  });

  it("32 秒样例有 A，R4 活动，无最终回复", () => {
    const frame = sampleS0At32s();
    expect(frame.playheadMs).toBe(32000);
    expect(frame.facts.some((fact) => fact.id === "A.status")).toBe(true);
    expect(frame.activeVisits.some((visit) => visit.stepId === "R4")).toBe(true);
    expect(frame.messages.some((message) => message.role === "assistant")).toBe(false);
    expect(frame.detail.localProgress).toBeGreaterThanOrEqual(0);
    expect(frame.detail.localProgress).toBeLessThanOrEqual(1);
  });

  it("S1 等待样例停在等待点且不是结束", () => {
    const frame = sampleS1Waiting();
    expect(frame.status).toBe("waiting");
    expect(frame.playheadMs).toBe(17000);
    expect(frame.controls.canSupplement).toBe(true);
    expect(frame.messages.some((message) => message.id === "assistant-prompt")).toBe(true);
  });

  it("片尾样例无活动实例但保留引用", () => {
    const frame = sampleS0Ended();
    expect(frame.status).toBe("ended");
    expect(frame.playheadMs).toBe(90000);
    expect(frame.activeVisits).toHaveLength(0);
    expect(frame.claims.map((claim) => claim.id)).toEqual(
      expect.arrayContaining(["claim-approved", "claim-limit", "claim-delta"]),
    );
  });
});
