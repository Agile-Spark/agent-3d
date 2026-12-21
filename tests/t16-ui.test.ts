import { describe, expect, it } from "vitest";
import { assembleFrame } from "../src/player/frame";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import { FLOW_NOTES, FLOW_POSITIONS } from "../src/ui/flowLayout";
import { mapFlowEdges, mapFlowNodes } from "../src/ui/flowMap";
import { nodeDisplayStatus, pendingRestore, stageDisplayStatus } from "../src/ui/present";
import { at, frameAt } from "./helpers";

function taken(frame: ReturnType<typeof frameAt>, id: string): boolean {
  return Boolean(mapFlowEdges(frame).find((edge) => edge.id === id)?.data.taken);
}

describe("T16 呈现层剩余修复", () => {
  it("S0 结束后未选条件边保持未走，S2 短路与 S4 重试按实际迁移区分", () => {
    const s0 = frameAt("S0", 90000);
    expect(taken(s0, "T2-M1")).toBe(false);
    expect(taken(s0, "T3-M1")).toBe(false);
    expect(taken(s0, "R6-R1")).toBe(false);
    expect(taken(s0, "M1-V2")).toBe(false);
    expect(taken(s0, "M1-M4")).toBe(false);
    expect(taken(s0, "T4-M1")).toBe(true);
    expect(taken(s0, "M1-M2")).toBe(true);

    const s2 = frameAt("S2", 33000);
    expect(taken(s2, "T2-M1")).toBe(true);
    expect(taken(s2, "M1-V2")).toBe(true);
    expect(taken(s2, "M1-M2")).toBe(false);

    const s4Retry = frameAt("S4", 30000);
    expect(s4Retry.activeVisits.some((visit) => visit.stepId === "T3" && visit.attempt === 2)).toBe(true);
    expect(taken(s4Retry, "T3-T3")).toBe(true);
    expect(taken(s4Retry, "T3-M1")).toBe(false);

    const s3 = frameAt("S3", 45000);
    expect(taken(s3, "R6-R1")).toBe(true);
  });

  it("S1 等待前与等待中把待恢复路径标阻断，检索轨保持跳过", () => {
    const before = frameAt("S1", 14000);
    expect(pendingRestore(before)).toBe(true);
    expect(nodeDisplayStatus(before, "skipped", "T1")).toBe("blocked");
    expect(nodeDisplayStatus(before, "skipped", "P4")).toBe("blocked");
    expect(nodeDisplayStatus(before, "skipped", "R1")).toBe("skipped");
    expect(stageDisplayStatus(before, before.stages.find((stage) => stage.id === 3)?.status ?? "pending")).toBe(
      "blocked",
    );
    expect(mapFlowNodes(before).find((node) => node.id === "T1")?.data).toEqual(
      expect.objectContaining({ kind: "step", status: "blocked" }),
    );
    expect(mapFlowNodes(before).find((node) => node.id === "R1")?.data).toEqual(
      expect.objectContaining({ kind: "step", status: "skipped" }),
    );

    const waiting = frameAt("S1", 17000);
    expect(nodeDisplayStatus(waiting, "skipped", "T1")).toBe("blocked");
    expect(nodeDisplayStatus(waiting, "skipped", "R1")).toBe("skipped");
    expect(mapFlowNodes(waiting).find((node) => node.id === "R1")?.data).toEqual(
      expect.objectContaining({ kind: "step", status: "skipped" }),
    );

    const resumed = assembleFrame(reducePlayer(at("S1", 17000), { type: "supplement" }));
    expect(pendingRestore(resumed)).toBe(false);
    expect(mapFlowNodes(resumed).find((node) => node.id === "T1")?.data).toEqual(
      expect.objectContaining({ kind: "step", status: "pending" }),
    );
    expect(mapFlowNodes(resumed).find((node) => node.id === "R1")?.data).toEqual(
      expect.objectContaining({ kind: "step", status: "skipped" }),
    );

    const rewound = assembleFrame(
      reducePlayer(reducePlayer(reducePlayer(at("S1", 17000), { type: "supplement" }), { type: "pause" }), {
        type: "step",
        direction: -1,
      }),
    );
    expect(rewound.playheadMs).toBe(14000);
    expect(pendingRestore(rewound)).toBe(true);
    expect(mapFlowNodes(rewound).find((node) => node.id === "T1")?.data).toEqual(
      expect.objectContaining({ kind: "step", status: "blocked" }),
    );
    expect(mapFlowNodes(rewound).find((node) => node.id === "R1")?.data).toEqual(
      expect.objectContaining({ kind: "step", status: "skipped" }),
    );
  });

  it("超时注释离开 T3 自环，重检注释离开检索节点上缘", () => {
    const timeout = FLOW_NOTES.find((note) => note.id === "note-retry-t");
    const retry = FLOW_NOTES.find((note) => note.id === "note-retry-r");
    expect(timeout?.x).toBeGreaterThan(FLOW_POSITIONS.T3.x);
    expect(retry?.y ?? 0).toBeLessThan(FLOW_POSITIONS.R1.y - 16);
  });

  it("运行态节点包装不进入 Tab，ready 仍不可聚焦", () => {
    const ready = mapFlowNodes(assembleFrame(createInitialState("S0")));
    expect(ready.filter((node) => node.type === "step").every((node) => node.focusable === false)).toBe(true);
    const live = mapFlowNodes(frameAt("S0", 32000));
    expect(live.filter((node) => node.type === "step").every((node) => node.focusable === false)).toBe(true);
  });
});
