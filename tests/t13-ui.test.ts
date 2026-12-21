import { describe, expect, it } from "vitest";
import { assembleFrame } from "../src/player/frame";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import { detailExtras } from "../src/ui/detailExtras";
import { mapFlowEdges, mapFlowNodes } from "../src/ui/flowMap";
import { displayCopy, nodeDisplayStatus, stageDisplayStatus, supplemented } from "../src/ui/present";
import { at, frameAt } from "./helpers";

describe("T13 呈现层修复", () => {
  it("S1 等待时把后续跳过映射为阻断，补充后真正跳过仍是跳过", () => {
    const waiting = frameAt("S1", 17000);
    const t1 = waiting.graphNodes.find((node) => node.stepId === "T1");
    const r1 = waiting.graphNodes.find((node) => node.stepId === "R1");
    expect(waiting.status).toBe("waiting");
    expect(t1?.status).toBe("skipped");
    expect(r1?.status).toBe("skipped");
    expect(nodeDisplayStatus(waiting, t1?.status ?? "pending", "T1")).toBe("blocked");
    expect(nodeDisplayStatus(waiting, r1?.status ?? "pending", "R1")).toBe("skipped");
    expect(stageDisplayStatus(waiting, waiting.stages.find((stage) => stage.id === 3)?.status ?? "pending")).toBe(
      "blocked",
    );

    const blocked = assembleFrame(reducePlayer(at("S1", 17000), { type: "selectNode", stepId: "T1" }));
    expect(blocked.playheadMs).toBe(17000);
    expect(blocked.detail.blockedReason).toContain("补充");
    expect(blocked.detail.output).toBe("—");

    const resumed = reducePlayer(at("S1", 17000), { type: "supplement" });
    const after = assembleFrame(resumed);
    expect(supplemented(after)).toBe(true);
    expect(after.graphNodes.find((node) => node.stepId === "T1")?.status).toBe("pending");
    expect(after.graphNodes.find((node) => node.stepId === "R1")?.status).toBe("skipped");
    expect(nodeDisplayStatus(after, "skipped", "R1")).toBe("skipped");
    const mapped = mapFlowNodes(after).find((node) => node.id === "T1");
    expect(mapped?.data).toEqual(expect.objectContaining({ kind: "step", status: "pending" }));
    const r1Mapped = mapFlowNodes(after).find((node) => node.id === "R1");
    expect(r1Mapped?.data).toEqual(expect.objectContaining({ kind: "step", status: "skipped" }));
    expect(mapFlowNodes(waiting).find((node) => node.id === "T1")?.data).toEqual(
      expect.objectContaining({ kind: "step", status: "blocked" }),
    );
  });

  it("S2 真正跳过保持跳过，输出为 —", () => {
    const ended = frameAt("S2", 33000);
    expect(ended.graphNodes.find((node) => node.stepId === "R1")?.status).toBe("skipped");
    expect(nodeDisplayStatus(ended, "skipped", "R1")).toBe("skipped");
    const skipped = assembleFrame(reducePlayer(at("S2", 33000), { type: "selectNode", stepId: "R1" }));
    expect(skipped.detail.output).toBe("—");
    expect(skipped.detail.blockedReason).toBeTruthy();
    expect(mapFlowNodes(ended).find((node) => node.id === "R1")?.data).toEqual(
      expect.objectContaining({ kind: "step", status: "skipped" }),
    );
  });

  it("S5 错误差额只留在核验对照字段，详情附加信息不重复 500", () => {
    const before = frameAt("S5", 78000);
    expect(before.teachingCompare).toBeNull();
    expect(JSON.stringify(before.messages)).not.toContain("500");

    let state = at("S5", 80000);
    state = reducePlayer(state, { type: "selectNode", stepId: "V1" });
    const v1 = assembleFrame(state);
    expect(v1.teachingCompare?.wrongValue).toBe("500");
    expect(v1.teachingCompare?.correctValue).toBe("50");
    expect(JSON.stringify(detailExtras(v1))).not.toContain("500");
    expect(mapFlowNodes(v1).find((node) => node.id === "V1")?.data).toEqual(
      expect.objectContaining({ kind: "step", intercepted: true }),
    );

    state = at("S5", 82000);
    state = reducePlayer(state, { type: "selectNode", stepId: "V2" });
    const v2 = assembleFrame(state);
    expect(v2.teachingCompare?.wrongValue).toBe("500");
    expect(JSON.stringify(detailExtras(v2))).not.toContain("500");
    expect(displayCopy(v2.detail.explanation)).toContain("回复区");
    expect(displayCopy(v2.detail.action)).toBe("回复区分句显示");
    expect(v2.detail.explanation).toContain("对话栏");

    const back = assembleFrame(reducePlayer(at("S5", 82000), { type: "seek", atMs: 78000 }));
    expect(back.teachingCompare).toBeNull();
    expect(mapFlowNodes(back).find((node) => node.id === "V1")?.data).toEqual(
      expect.objectContaining({ kind: "step", intercepted: false }),
    );

    const ended = frameAt("S5", 90000);
    expect(ended.messages.map((message) => message.segments.map((segment) => segment.text).join("")).join("")).toContain(
      "50 元",
    );
    expect(JSON.stringify(ended.messages)).not.toContain("500");
  });

  it("单路情景把分叉注释改成单路，ready 节点不可聚焦", () => {
    const ready = assembleFrame(createInitialState("S0"));
    expect(mapFlowNodes(ready).filter((node) => node.type === "step").every((node) => !node.focusable)).toBe(true);

    const s0 = frameAt("S0", 20000);
    expect(mapFlowNodes(s0).find((node) => node.id === "note-fork")?.data).toEqual(
      expect.objectContaining({ text: "并行 / 单路" }),
    );
    const s1 = assembleFrame(reducePlayer(at("S1", 17000), { type: "supplement" }));
    expect(mapFlowNodes(s1).find((node) => node.id === "note-fork")?.data).toEqual(
      expect.objectContaining({ text: "单路" }),
    );
    expect(mapFlowEdges(s0).some((edge) => edge.label === "知识来源")).toBe(false);
  });
});
