import type { OfflineStepId, OnlineStepId, StepId } from "../types/contract";

export const NODE_WIDTH = 128;
export const NODE_HEIGHT = 64;
export const GROUP_PAD_X = 16;
export const GROUP_PAD_Y = 48;
export const GROUP_PAD_BOTTOM = 18;
export const NODE_GAP_X = 18;
export const NODE_GAP_Y = 20;
export const GROUP_GAP_X = 36;
export const GROUP_GAP_Y = 64;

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

function rowWidth(count: number): number {
  return GROUP_PAD_X * 2 + count * NODE_WIDTH + (count - 1) * NODE_GAP_X;
}

function groupHeight(rows = 1): number {
  return GROUP_PAD_Y + rows * NODE_HEIGHT + (rows - 1) * NODE_GAP_Y + GROUP_PAD_BOTTOM;
}

function placeRow(
  ids: readonly StepId[],
  originX: number,
  originY: number,
): Record<string, Point> {
  const placed: Record<string, Point> = {};
  ids.forEach((id, index) => {
    placed[id] = {
      x: originX + GROUP_PAD_X + index * (NODE_WIDTH + NODE_GAP_X),
      y: originY + GROUP_PAD_Y,
    };
  });
  return placed;
}

const I_STEPS: readonly OnlineStepId[] = ["I1", "I2", "I3"];
const P_STEPS: readonly OnlineStepId[] = ["P1", "P2", "P3", "P4"];
const T_STEPS: readonly OnlineStepId[] = ["T1", "T2", "T3", "T4"];
const R_STEPS: readonly OnlineStepId[] = ["R1", "R2", "R3", "R4", "R5", "R6"];
const M_STEPS: readonly OnlineStepId[] = ["M1", "M2", "M3", "M4"];
const G_TOP: readonly OnlineStepId[] = ["G1", "G2", "G3", "G4"];
const G_BOTTOM: readonly OnlineStepId[] = ["G5", "G6", "G7", "G8"];
const V_STEPS: readonly OnlineStepId[] = ["V1", "V2", "V3"];
const K_STEPS: readonly OfflineStepId[] = ["K1", "K2", "K3", "K4", "K5"];

const ROW1_Y = 0;
const T_Y = 0;
const R_Y = T_Y + groupHeight() + GROUP_GAP_Y;
const K_Y = R_Y + groupHeight() + GROUP_GAP_Y;
const ROW2_Y = K_Y + groupHeight() + GROUP_GAP_Y;

const I_X = 0;
const P_X = I_X + rowWidth(3) + GROUP_GAP_X;
const TR_X = P_X + rowWidth(4) + GROUP_GAP_X;

const M_X = 0;
const G_X = M_X + rowWidth(4) + GROUP_GAP_X;
const V_X = G_X + rowWidth(4) + GROUP_GAP_X;

export const FLOW_GROUPS: readonly GroupBox[] = [
  { id: "group-I", title: "01 接收问题", x: I_X, y: ROW1_Y, width: rowWidth(3), height: groupHeight() },
  { id: "group-P", title: "02 识别与路由", x: P_X, y: ROW1_Y, width: rowWidth(4), height: groupHeight() },
  { id: "group-T", title: "03A 查询单据", x: TR_X, y: T_Y, width: rowWidth(4), height: groupHeight() },
  { id: "group-R", title: "03B 检索制度", x: TR_X, y: R_Y, width: rowWidth(6), height: groupHeight() },
  {
    id: "group-K",
    title: "旁路 · 离线建库（提问前已完成，不计入在线播放）",
    x: TR_X,
    y: K_Y,
    width: rowWidth(6),
    height: groupHeight(),
  },
  { id: "group-M", title: "04 合并与计算", x: M_X, y: ROW2_Y, width: rowWidth(4), height: groupHeight() },
  {
    id: "group-G",
    title: "05 生成草稿",
    x: G_X,
    y: ROW2_Y,
    width: rowWidth(4),
    height: groupHeight(2),
  },
  { id: "group-V", title: "06 核验与回复", x: V_X, y: ROW2_Y, width: rowWidth(3), height: groupHeight() },
];

export const FLOW_POSITIONS: Record<StepId, Point> = {
  ...placeRow(I_STEPS, I_X, ROW1_Y),
  ...placeRow(P_STEPS, P_X, ROW1_Y),
  ...placeRow(T_STEPS, TR_X, T_Y),
  ...placeRow(R_STEPS, TR_X, R_Y),
  ...placeRow(K_STEPS, TR_X, K_Y),
  ...placeRow(M_STEPS, M_X, ROW2_Y),
  ...placeRow(G_TOP, G_X, ROW2_Y),
  ...placeRow(G_BOTTOM, G_X, ROW2_Y + NODE_HEIGHT + NODE_GAP_Y),
  ...placeRow(V_STEPS, V_X, ROW2_Y),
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

export function relativePosition(stepId: StepId): Point {
  const absolute = FLOW_POSITIONS[stepId];
  const group = FLOW_GROUPS.find((item) => item.id === FLOW_PARENT[stepId]);
  if (!group) {
    return absolute;
  }
  return { x: absolute.x - group.x, y: absolute.y - group.y };
}
