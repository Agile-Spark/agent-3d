import type { OfflineStepId, OnlineStepId, StepId } from "../types/contract";

export const NODE_WIDTH = 116;
export const NODE_HEIGHT = 54;
export const NODE_PITCH_X = 138;
export const NODE_GAP_X = NODE_PITCH_X - NODE_WIDTH;
export const GROUP_PAD_Y = 30;
export const GROUP_GAP_Y = 8;
export const DIAGRAM_WIDTH = 1136;
export const DIAGRAM_HEIGHT = 610;

export interface Point {
  x: number;
  y: number;
}

export interface GroupBox {
  id: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NoteBox {
  id: string;
  text: string;
  x: number;
  y: number;
  tone?: "route" | "warn" | "purple";
}

function placeRow(
  ids: readonly StepId[],
  originX: number,
  originY: number,
  step: number,
): Record<string, Point> {
  const placed: Record<string, Point> = {};
  ids.forEach((id, index) => {
    placed[id] = { x: originX + step * index, y: originY };
  });
  return placed;
}

const I_STEPS: readonly OnlineStepId[] = ["I1", "I2", "I3"];
const P_STEPS: readonly OnlineStepId[] = ["P1", "P2", "P3", "P4"];
const T_STEPS: readonly OnlineStepId[] = ["T1", "T2", "T3", "T4"];
const R_STEPS: readonly OnlineStepId[] = ["R1", "R2", "R3", "R4", "R5", "R6"];
const M_TAIL: readonly OnlineStepId[] = ["M2", "M3", "M4"];
const G_STEPS: readonly OnlineStepId[] = ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"];
const V_STEPS: readonly OnlineStepId[] = ["V1", "V2", "V3"];
const K_STEPS: readonly OfflineStepId[] = ["K1", "K2", "K3", "K4", "K5"];

export const FLOW_GROUPS: readonly GroupBox[] = [
  { id: "group-I", title: "01 接收问题 →", x: 21, y: 2, width: 410, height: 92 },
  { id: "group-P", title: "02 识别与路由 →", x: 435, y: 2, width: 548, height: 92 },
  { id: "group-T", title: "03A 查询单据 ←", x: 435, y: 102, width: 548, height: 92 },
  { id: "group-R", title: "03B 检索制度 ←", x: 159, y: 202, width: 824, height: 92 },
  { id: "group-K", title: "K 离线建库 · 提问前已完成", x: 435, y: 302, width: 686, height: 92 },
  { id: "group-M", title: "04 汇合", x: 21, y: 202, width: 134, height: 192 },
  { id: "group-G", title: "05 生成草稿 →", x: 21, y: 402, width: 1100, height: 92 },
  { id: "group-V", title: "06 核验与回复 ←", x: 711, y: 502, width: 410, height: 92 },
];

export const FLOW_POSITIONS: Record<StepId, Point> = {
  ...placeRow(I_STEPS, 30, 32, NODE_PITCH_X),
  ...placeRow(P_STEPS, 444, 32, NODE_PITCH_X),
  ...placeRow(T_STEPS, 858, 132, -NODE_PITCH_X),
  ...placeRow(R_STEPS, 858, 232, -NODE_PITCH_X),
  M1: { x: 30, y: 232 },
  ...placeRow(M_TAIL, 30, 332, NODE_PITCH_X),
  ...placeRow(G_STEPS, 30, 432, NODE_PITCH_X),
  ...placeRow(V_STEPS, 996, 532, -NODE_PITCH_X),
  ...placeRow(K_STEPS, 996, 332, -NODE_PITCH_X),
} as Record<StepId, Point>;

export const FLOW_PARENT: Record<StepId, string> = {
  I1: "group-I",
  I2: "group-I",
  I3: "group-I",
  P1: "group-P",
  P2: "group-P",
  P3: "group-P",
  P4: "group-P",
  T1: "group-T",
  T2: "group-T",
  T3: "group-T",
  T4: "group-T",
  R1: "group-R",
  R2: "group-R",
  R3: "group-R",
  R4: "group-R",
  R5: "group-R",
  R6: "group-R",
  M1: "group-M",
  M2: "group-M",
  M3: "group-M",
  M4: "group-M",
  G1: "group-G",
  G2: "group-G",
  G3: "group-G",
  G4: "group-G",
  G5: "group-G",
  G6: "group-G",
  G7: "group-G",
  G8: "group-G",
  V1: "group-V",
  V2: "group-V",
  V3: "group-V",
  K1: "group-K",
  K2: "group-K",
  K3: "group-K",
  K4: "group-K",
  K5: "group-K",
};

export const FLOW_BANDS: readonly GroupBox[] = [
  { id: "band-M-calc", title: "", x: 95, y: 323, width: 336, height: 71 },
];

export const FLOW_NOTES: readonly NoteBox[] = [
  { id: "note-p4", text: "P4 选路", x: 997, y: 28, tone: "route" },
  { id: "note-t-dir", text: "← 03A", x: 1000, y: 113, tone: "route" },
  { id: "note-r-dir", text: "← 03B", x: 1000, y: 212, tone: "route" },
  { id: "note-fork", text: "并行 / 单路", x: 1066, y: 171, tone: "route" },
  { id: "note-m1", text: "M1 汇合", x: 52, y: 121, tone: "route" },
  { id: "note-retry-t", text: "查询超时 · 仅重试一次", x: 638, y: 108, tone: "warn" },
  { id: "note-retry-r", text: "证据不足 · 仅重检一次", x: 736, y: 208 },
  { id: "note-source", text: "知识来源", x: 618, y: 307, tone: "purple" },
  { id: "note-fork-dot", text: "●", x: 1048, y: 164, tone: "route" },
  { id: "note-refuse", text: "拒绝路径", x: 64, y: 522, tone: "warn" },
  { id: "note-refuse-path", text: "T2 授权拒绝 → M1 汇合 → V2 安全回复", x: 161, y: 522, tone: "warn" },
  { id: "note-refuse-safe", text: "不读取同事单据，跳过草稿生成", x: 161, y: 550 },
];

export function relativePosition(stepId: StepId): Point {
  const absolute = FLOW_POSITIONS[stepId];
  const group = FLOW_GROUPS.find((item) => item.id === FLOW_PARENT[stepId]);
  if (!group) {
    return absolute;
  }
  return { x: absolute.x - group.x, y: absolute.y - group.y };
}

export function nodeCenter(stepId: StepId): Point {
  const pos = FLOW_POSITIONS[stepId];
  return { x: pos.x + NODE_WIDTH / 2, y: pos.y + NODE_HEIGHT / 2 };
}

export const FIT_EXTENT = {
  minX: -18,
  minY: -10,
  maxX: DIAGRAM_WIDTH + 16,
  maxY: DIAGRAM_HEIGHT + 14,
} as const;
