import { describe, expect, it } from "vitest";
import { ONLINE_STEP_IDS } from "../src/content/steps";
import { OFFLINE_GROUP } from "../src/content/chain";
import { assembleFrame } from "../src/player/frame";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import {
  DIAGRAM_HEIGHT,
  DIAGRAM_WIDTH,
  FLOW_GROUPS,
  FLOW_POSITIONS,
  NODE_HEIGHT,
  NODE_PITCH_X,
  NODE_WIDTH,
} from "../src/ui/flowLayout";
import { detailExtras } from "../src/ui/detailExtras";
import { mapFlowEdges, mapFlowNodes, parallelActiveIds } from "../src/ui/flowMap";
import { at, frameAt } from "./helpers";

describe("完整 React Flow 画布映射", () => {
  it("一张图覆盖 32 个在线节点、K1–K5 和固定坐标", () => {
    const frame = assembleFrame(createInitialState("S0"));
    const nodes = mapFlowNodes(frame);
    const stepIds = nodes.filter((node) => node.type === "step").map((node) => node.id);
    expect(stepIds).toEqual(expect.arrayContaining([...ONLINE_STEP_IDS, ...OFFLINE_GROUP.steps]));
    expect(stepIds).toHaveLength(37);
    expect(nodes.filter((node) => node.type === "group")).toHaveLength(8);
    for (const node of nodes) {
      expect(node.width).toBeGreaterThan(0);
      expect(node.height).toBeGreaterThan(0);
    }
    for (const id of [...ONLINE_STEP_IDS, ...OFFLINE_GROUP.steps]) {
      expect(FLOW_POSITIONS[id]).toEqual(expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }));
    }
    const edges = mapFlowEdges(frame);
    expect(edges.some((edge) => edge.id === "P4-T1")).toBe(true);
    expect(edges.some((edge) => edge.id === "P4-R1")).toBe(true);
    expect(edges.some((edge) => edge.id === "R6-R1")).toBe(true);
    expect(edges.some((edge) => edge.id === "T3-T3")).toBe(true);
    expect(edges.some((edge) => edge.id === "M1-V2")).toBe(true);
    expect(edges.some((edge) => edge.id === "K5-R4")).toBe(true);
    expect(NODE_WIDTH).toBe(116);
    expect(NODE_HEIGHT).toBe(54);
    expect(NODE_PITCH_X).toBe(138);
    expect(DIAGRAM_WIDTH).toBe(1136);
    expect(DIAGRAM_HEIGHT).toBe(610);
    expect(FLOW_POSITIONS.I1.x).toBeLessThan(FLOW_POSITIONS.I3.x);
    expect(FLOW_POSITIONS.P1.x).toBeLessThan(FLOW_POSITIONS.P4.x);
    expect(FLOW_POSITIONS.T1.x).toBeGreaterThan(FLOW_POSITIONS.T4.x);
    expect(FLOW_POSITIONS.R1.x).toBeGreaterThan(FLOW_POSITIONS.R6.x);
    expect(FLOW_POSITIONS.K1.x).toBeGreaterThan(FLOW_POSITIONS.K5.x);
    expect(FLOW_POSITIONS.V1.x).toBeGreaterThan(FLOW_POSITIONS.V3.x);
    expect(FLOW_POSITIONS.T1.x).toBe(FLOW_POSITIONS.R1.x);
    expect(FLOW_POSITIONS.P4.x).toBe(FLOW_POSITIONS.T1.x);
    expect(FLOW_POSITIONS.M1.x).toBeLessThan(FLOW_POSITIONS.R6.x);
    expect(FLOW_POSITIONS.G1.y).toBeGreaterThan(FLOW_POSITIONS.M4.y);
    expect(FLOW_POSITIONS.V1.y).toBeGreaterThan(FLOW_POSITIONS.G8.y);
    const retrieval = FLOW_GROUPS.find((group) => group.id === "group-R");
    const offline = FLOW_GROUPS.find((group) => group.id === "group-K");
    expect(retrieval).toBeDefined();
    expect(offline).toBeDefined();
    if (!retrieval || !offline) {
      throw new Error("缺少检索或离线分组");
    }
    expect(offline.y).toBeGreaterThan(retrieval.y);
    expect(edges.find((edge) => edge.id === "K3-R2")?.label).toBeUndefined();
    expect(edges.find((edge) => edge.id === "K5-R4")?.label).toBeUndefined();
    expect(nodes.find((node) => node.id === "note-source")?.data).toEqual(
      expect.objectContaining({ kind: "note", text: "知识来源" }),
    );
    expect(nodes.filter((node) => node.type !== "step").every((node) => node.focusable === false)).toBe(true);
    expect(nodes.filter((node) => node.type === "step").every((node) => node.focusable === false)).toBe(true);
  });

  it("S0 并行停点两节点同时高亮，回退到同一停点映射一致", () => {
    const at20 = frameAt("S0", 20000);
    expect(parallelActiveIds(at20).sort()).toEqual(["R1", "T1"]);
    const nodes = mapFlowNodes(at20).filter((node) => node.type === "step" && node.data.kind === "step");
    const active = nodes.filter((node) => node.data.kind === "step" && node.data.active).map((node) => node.id).sort();
    expect(active).toEqual(["R1", "T1"]);

    const target = at("S0", 20000);
    const replayed = assembleFrame(target);
    expect(mapFlowNodes(replayed).map((node) => node.id)).toEqual(mapFlowNodes(at20).map((node) => node.id));
    expect(parallelActiveIds(replayed)).toEqual(parallelActiveIds(at20));
  });

  it("未走分支只保留条件，不把边标成已走", () => {
    const s2 = frameAt("S2", 33000);
    const retrieval = mapFlowEdges(s2).find((edge) => edge.id === "P4-R1");
    expect(retrieval?.data.taken).toBe(false);
    expect(retrieval?.data.condition).toContain("检索");
    const skipped = reducePlayer(at("S2", 20000), { type: "selectNode", stepId: "R1" });
    expect(assembleFrame(skipped).detail.blockedReason).toBeTruthy();
    expect(assembleFrame(skipped).detail.output).toBe("—");
  });

  it("S3 回边与 S4 自环在对应情景可标为已走", () => {
    const s3 = frameAt("S3", 50000);
    expect(mapFlowEdges(s3).find((edge) => edge.id === "R6-R1")?.data.taken).toBe(true);
    const s4 = frameAt("S4", 40000);
    expect(mapFlowEdges(s4).find((edge) => edge.id === "T3-T3")?.data.taken).toBe(true);
  });

  it("点节点打开详情，切情景后无旧焦点残留", () => {
    let state = at("S0", 32000);
    state = reducePlayer(state, { type: "selectNode", stepId: "T4" });
    const detail = assembleFrame(state).detail;
    expect(detail.input.length).toBeGreaterThan(0);
    expect(detail.action.length).toBeGreaterThan(0);
    expect(detail.destination.length).toBeGreaterThan(0);
    state = reducePlayer(state, { type: "selectScenario", scenarioId: "S5" });
    const next = assembleFrame(state);
    expect(next.status).toBe("ready");
    expect(next.focusVisitKey).toBeNull();
    expect(next.expanded).toBe(false);
    expect(next.messages).toHaveLength(0);
  });

  it("工作流栏只映射阶段状态，ready 时六行待执行", () => {
    const ready = assembleFrame(createInitialState("S0"));
    expect(ready.stages).toHaveLength(6);
    expect(ready.stages.every((stage) => stage.status === "pending")).toBe(true);
    const parallel = frameAt("S0", 20000);
    expect(parallel.stages.find((stage) => stage.id === 3)?.status).toBe("active");
    expect(parallelActiveIds(parallel).sort()).toEqual(["R1", "T1"]);
    const waiting = frameAt("S1", 17000);
    expect(waiting.status).toBe("waiting");
    expect(waiting.graphNodes.find((node) => node.stepId === "P3")?.status).toBe("waiting");
    const skipped = frameAt("S2", 33000);
    expect(skipped.stages.find((stage) => stage.id === 5)?.status).toBe("skipped");
  });

  it("详情补上模拟数据、前后对照和分支重试原因", () => {
    let state = at("S0", 33000);
    state = reducePlayer(state, { type: "selectNode", stepId: "M1" });
    const merge = detailExtras(assembleFrame(state));
    expect(merge.simulatedData.some((item) => item.includes("A.status"))).toBe(true);
    expect(merge.beforeAfter.some((item) => item.includes("变更后"))).toBe(true);
    expect(merge.branchRetry.length).toBeGreaterThan(0);

    state = at("S4", 40000);
    state = reducePlayer(state, { type: "selectNode", stepId: "T3" });
    const t3 = detailExtras(assembleFrame(state));
    expect(t3.branchRetry.some((item) => item.includes("第 2 次") || item.includes("超时"))).toBe(true);

    state = at("S2", 20000);
    state = reducePlayer(state, { type: "selectNode", stepId: "R1" });
    const skipped = detailExtras(assembleFrame(state));
    expect(skipped.branchRetry.some((item) => item.includes("未选择") || item.includes("分支") || item.includes("条件"))).toBe(
      true,
    );

    state = at("S5", 80000);
    state = reducePlayer(state, { type: "selectNode", stepId: "V1" });
    const v1Frame = assembleFrame(state);
    const v1 = detailExtras(v1Frame);
    expect(v1Frame.teachingCompare?.wrongValue).toBe("500");
    expect(v1.beforeAfter.some((item) => item.includes("500"))).toBe(false);
    expect(JSON.stringify(v1)).not.toContain("500 元");
  });
});
