import { describe, expect, it } from "vitest";
import { ONLINE_STEP_IDS, OFFLINE_STEP_IDS, STEPS } from "../src/content/steps";
import { SCENARIO_CARDS } from "../src/content/public";

describe("Q01 独立基准", () => {
  it("32 个在线步骤和 5 个离线步骤齐全", () => {
    expect(ONLINE_STEP_IDS).toHaveLength(32);
    expect(OFFLINE_STEP_IDS).toHaveLength(5);
    expect(STEPS.I1.durationMs).toBe(3000);
    expect(STEPS.T4.durationMs).toBe(2000);
    expect(STEPS.V3.durationMs).toBe(2000);
  });

  it("六个预设情景", () => {
    expect(SCENARIO_CARDS.map((card) => card.id)).toEqual(["S0", "S1", "S2", "S3", "S4", "S5"]);
  });
});
