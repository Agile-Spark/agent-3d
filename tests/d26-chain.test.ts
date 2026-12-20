import { describe, expect, it } from "vitest";
import { CHAIN_GROUPS, NODE_SPECS, OFFLINE_GROUP } from "../src/content/chain";
import { ONLINE_STEP_IDS } from "../src/content/steps";
import { assembleFrame } from "../src/player/frame";
import { createInitialState, reducePlayer } from "../src/player/reducer";
import { businessNext, businessPrev, decodeView, groupStatus, neighborKey, visibleOutput } from "../src/ui/chainView";
import { formatClock } from "../src/ui/format";
import { at, frameAt, started } from "./helpers";

describe("D15–D26 图谱与可见性", () => {
  it("覆盖 32 个在线节点和 K1–K5 内部规格", () => {
    expect(ONLINE_STEP_IDS).toHaveLength(32);
    expect(CHAIN_GROUPS.flatMap((group) => group.steps)).toEqual([...ONLINE_STEP_IDS]);
    for (const stepId of ONLINE_STEP_IDS) {
      expect(NODE_SPECS[stepId].ops.length).toBeGreaterThan(0);
    }
    expect(OFFLINE_GROUP.steps).toEqual(["K1", "K2", "K3", "K4", "K5"]);
  });

  it("点节点进入内部，返回全景不丢位置", () => {
    let state = at("S0", 32000);
    const ms = state.playheadMs;
    state = reducePlayer(state, { type: "selectNode", stepId: "R4" });
    expect(state.playheadMs).toBe(ms);
    expect(state.expanded).toBe(true);
    expect(state.focusVisitKey).toBe("R4#1");
    state = reducePlayer(state, { type: "setExpanded", expanded: false });
    expect(state.playheadMs).toBe(ms);
    expect(assembleFrame(state).expanded).toBe(false);
  });

  it("P4 可分到两路，M1 可回看两路输入", () => {
    const frame = frameAt("S0", 20000);
    expect(businessNext(frame, "P4")).toEqual(expect.arrayContaining(["T1", "R1"]));
    expect(formatClock(44999)).toBe("00:44");
    expect(businessPrev(frameAt("S0", 45000), "M1")).toEqual(["T4", "R6"]);
    expect(businessPrev(frameAt("S2", 30000), "M1")).toEqual(["T2"]);
    expect(businessPrev(frameAt("S4", 45000), "M1")).toEqual(["T3", "R6"]);
  });

  it("S0 在 32 秒不泄露 B/C，G7 追加跟随事件", () => {
    const mid = frameAt("S0", 32000);
    expect(mid.facts.map((fact) => fact.id)).toContain("A.status");
    expect(visibleOutput(mid, "R6").body).not.toContain("600");
    expect(frameAt("S0", 72999).generatedTokens).toEqual([]);
    expect(frameAt("S0", 73000).generatedTokens).toEqual(["50"]);
    expect(frameAt("S0", 75000).generatedTokens).toEqual(["50", "元"]);
    const decode = decodeView(frameAt("S0", 75000));
    expect(decodeView(frameAt("S0", 72999)).candidates[0]?.text).toBe("50");
    expect(decodeView(frameAt("S0", 73000)).candidates[0]?.text).toBe("元");
    expect(decode.candidates).toEqual([]);
    const back = reducePlayer(at("S0", 75000), { type: "seek", atMs: 72999 });
    expect(decodeView(assembleFrame(back))).toEqual(decodeView(frameAt("S0", 72999)));
    expect(decode.prefix).toBe("超出");
    expect(decode.appended).toEqual(["50", "元"]);
  });

  it("S2 不出现制度金额，S5 错值只在拦截对照", () => {
    const s2 = frameAt("S2", 60000);
    expect(s2.facts).toHaveLength(0);
    expect(JSON.stringify(s2.messages)).not.toContain("600");
    expect(JSON.stringify(s2.messages)).not.toContain("50");
    expect(s2.claims).toHaveLength(0);
    const planEnd = frameAt("S5", 90000);
    expect(JSON.stringify(planEnd.messages)).not.toContain("500");
    expect(frameAt("S5", 79999).teachingCompare).toBeNull();
    expect(frameAt("S5", 80000).teachingCompare?.wrongValue).toBe("500");
    expect(frameAt("S5", 80000).teachingCompare?.label).toBe("已拦截");
  });

  it("ready 不能靠选节点启动", () => {
    const state = reducePlayer(createInitialState("S0"), { type: "selectNode", stepId: "P4" });
    expect(state.status).toBe("ready");
  });

  it("自动镜头在步骤终点保留刚完成的结果", () => {
    expect(frameAt("S0", 52999).detail.stepId).toBe("M3");
    expect(frameAt("S0", 53000).detail.stepId).toBe("M3");
    expect(frameAt("S0", 53000).facts.some((fact) => fact.id === "C.delta")).toBe(true);
    expect(frameAt("S0", 53001).detail.stepId).toBe("M4");
  });

  it("展开查看节点后拖动时间轴仍停在该节点", () => {
    let state = at("S0", 50999);
    state = reducePlayer(state, { type: "selectNode", stepId: "M3" });
    expect(state.expanded).toBe(true);
    expect(state.focusVisitKey).toBe("M3#1");
    state = reducePlayer(state, { type: "seek", atMs: 53000 });
    expect(state.playheadMs).toBe(53000);
    expect(state.expanded).toBe(true);
    expect(state.focusVisitKey).toBe("M3#1");
    expect(assembleFrame(state).facts.some((fact) => fact.id === "C.delta")).toBe(true);
  });

  it("R4 可打开旁路 K5，退出不跳时，单步离开后恢复自动聚焦", () => {
    const r4 = reducePlayer(at("S0", 32000), { type: "selectNode", stepId: "R4" });
    const offline = reducePlayer(r4, { type: "selectOffline", stepId: "K5" });
    expect(assembleFrame(offline).detail.stepId).toBe("K5");
    expect(offline.playheadMs).toBe(32000);
    const restored = reducePlayer(offline, { type: "setExpanded", expanded: false });
    expect(restored.playheadMs).toBe(32000);
    const next = reducePlayer(restored, { type: "step", direction: 1 });
    expect(next.playheadMs).toBe(36000);
    expect(assembleFrame(next).detail.stepId).toBe("R5");
    const back = reducePlayer(restored, { type: "seek", atMs: 30000 });
    expect(assembleFrame(back).detail.stepId).not.toBe("R4");
    expect(reducePlayer(restored, { type: "resume" }).manualFocus).toBe(false);
  });

  it("S1 自动等待时阻止越界但可后退，补充后从等待点续播", () => {
    let state = started("S1");
    const runId = state.runId;
    state = reducePlayer(state, { type: "tick", runId, nowMs: 0 });
    for (let index = 1; index <= 6; index += 1) {
      state = reducePlayer(state, { type: "tick", runId, nowMs: index * 1500 });
    }
    expect(state.status).toBe("waiting");
    expect(state.playheadMs).toBe(17000);
    const blocked = reducePlayer(state, { type: "selectNode", stepId: "R4" });
    expect(blocked.playheadMs).toBe(17000);
    expect(assembleFrame(blocked).detail.blockedReason).toContain("补充");
    expect(reducePlayer(state, { type: "step", direction: -1 }).playheadMs).toBeLessThan(17000);
    state = reducePlayer(state, { type: "supplement" });
    state = reducePlayer(state, { type: "tick", runId, nowMs: 20000 });
    expect(state.playheadMs).toBe(17000);
    state = reducePlayer(state, { type: "tick", runId, nowMs: 21500 });
    expect(state.playheadMs).toBeGreaterThan(17000);
    const restarted = reducePlayer(state, { type: "restart" });
    expect(reducePlayer(restarted, { type: "tick", runId, nowMs: 22000 })).toBe(restarted);
  });

  it("重试按实例导航，不提前显示后续结果", () => {
    const recall = frameAt("S3", 32000);
    expect(recall.retrievalIds).not.toContain("sh-lodging");
    expect(recall.visits.find((visit) => visit.key === "R1#1")?.reason).not.toContain("未找到");
    const first = frameAt("S3", 41000);
    expect(businessNext(first, "R6")).toEqual(["R1"]);
    expect(neighborKey(first, "R1", 1)).toBe("R1#2");
    expect(groupStatus(frameAt("S3", 46000), "R")).toBe("active");
    const query = frameAt("S4", 29000).visits.find((visit) => visit.key === "T3#1");
    expect(query?.reason).toBe("");
    expect(query?.outcome).toBe("");
  });

  it("片尾仍保留最终事实，切回同位置投影一致", () => {
    const end = frameAt("S0", 90000);
    expect(end.status).toBe("ended");
    expect(end.facts.map((fact) => fact.id)).toEqual(expect.arrayContaining(["C.formula", "B.clause"]));
    expect(frameAt("S0", 90000).facts).toEqual(end.facts);
  });
});
