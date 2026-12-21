import { CANONICAL_NEXT, OFFLINE_GROUP } from "../content/chain";
import { OFFLINE_STEP_IDS, ONLINE_STEP_IDS, STEPS } from "../content/steps";
import type { Frame, OnlineStepId, StepId, VisitStatus } from "../types/contract";
import { businessNext, nodeOf, reachableOnline } from "./chainView";
import {
  FIT_EXTENT,
  FLOW_BANDS,
  FLOW_GROUPS,
  FLOW_NOTES,
  FLOW_POSITIONS,
  NODE_HEIGHT,
  NODE_WIDTH,
} from "./flowLayout";
import { nodeDisplayStatus } from "./present";

export interface FlowStepData extends Record<string, unknown> {
  kind: "step";
  stepId: StepId;
  title: string;
  status: VisitStatus;
  attempt: number;
  active: boolean;
  selected: boolean;
  reachable: boolean;
  disabled: boolean;
  offline: boolean;
  intercepted: boolean;
  explanation: string;
}

export interface FlowGroupData extends Record<string, unknown> {
  kind: "group";
  title: string;
  groupId: string;
}

export interface FlowNoteData extends Record<string, unknown> {
  kind: "note";
  text: string;
  tone?: "route" | "warn" | "purple";
}

export type FlowNodeData = FlowStepData | FlowGroupData | FlowNoteData;

export interface MappedFlowNode {
  id: string;
  type: "group" | "step" | "note" | "band";
  position: { x: number; y: number };
  parentId?: string;
  extent?: "parent";
  draggable: false;
  selectable: boolean;
  connectable: false;
  focusable: boolean;
  zIndex: number;
  data: FlowNodeData;
  width: number;
  height: number;
  style: { width: number; height: number };
  measured?: { width: number; height: number };
}

export interface FlowEdgeData extends Record<string, unknown> {
  taken: boolean;
  active: boolean;
  condition: string;
  sourceKind: "main" | "condition" | "source";
}

export interface MappedFlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  type: "route";
  label?: string;
  data: FlowEdgeData;
}

const EDGE_CONDITIONS: Record<string, string> = {
  "P4-T1": "任务需要查询审批时走工具轨",
  "P4-R1": "任务需要比较住宿标准时走检索轨",
  "T2-M1": "授权拒绝后直接汇合，不查询记录",
  "T3-T3": "查询超时且尚未重试时自环再查一次",
  "T3-M1": "第二次仍超时后汇合，无可用审批状态",
  "T3-T4": "查询成功后整理字段",
  "R6-R1": "首次证据不足时改写查询再检索一轮",
  "R6-M1": "选证结束或再次证据不足后汇合",
  "M1-M2": "两路事实齐全时核对口径并计算",
  "M1-M4": "只需审批结果时跳过差额计算",
  "M1-V2": "拒绝或无法继续生成时改走安全模板",
  "K5-R4": "在线召回读取提问前建好的双索引",
  "K3-R2": "在线范围过滤使用离线标注的权限与生效期",
};

const CONDITION_EDGES = new Set(["T2-M1", "T3-M1", "T3-T3", "R6-R1", "M1-M4", "M1-V2"]);

function edgeCondition(source: string, target: string): string {
  return EDGE_CONDITIONS[`${source}-${target}`] ?? "按当前情景的已选路径继续";
}

function sourceSettled(status: VisitStatus): boolean {
  return status === "done" || status === "failed";
}

function visitReached(frame: Frame, stepId: OnlineStepId): boolean {
  return frame.visits.some((visit) => visit.stepId === stepId && visit.startMs <= frame.playheadMs);
}

function occurredRecheck(frame: Frame): boolean {
  return frame.visits.some(
    (sourceVisit) =>
      sourceVisit.stepId === "R6" &&
      sourceVisit.startMs <= frame.playheadMs &&
      frame.visits.some(
        (retryVisit) =>
          retryVisit.stepId === "R1" &&
          retryVisit.attempt === sourceVisit.attempt + 1 &&
          retryVisit.startMs <= frame.playheadMs,
      ),
  );
}

function visitTaken(frame: Frame, source: OnlineStepId, target: OnlineStepId): boolean {
  if (!reachableOnline(frame, source) || !reachableOnline(frame, target)) {
    return false;
  }
  const sourceNode = nodeOf(frame, source);
  if (!sourceNode || sourceNode.status === "pending" || sourceNode.status === "skipped") {
    return false;
  }
  if (source === target) {
    return frame.visits.some((visit) => visit.stepId === source && visit.attempt > 1 && visit.startMs <= frame.playheadMs);
  }
  // 重检边跟截至当前停点已发生的实例迁移，不被当前 R6 尝试覆盖。
  if (source === "R6" && target === "R1") {
    return occurredRecheck(frame);
  }
  // 汇合边只在当前 R6 已结束且 M1 实际开始后标已走。
  if (source === "R6" && target === "M1") {
    if (!sourceSettled(sourceNode.status) || !visitReached(frame, "M1")) {
      return false;
    }
    return businessNext(frame, source).includes(target);
  }
  if (CONDITION_EDGES.has(`${source}-${target}`) && !sourceSettled(sourceNode.status)) {
    return false;
  }
  return businessNext(frame, source).includes(target);
}

function edgeActive(frame: Frame, source: string, target: string): boolean {
  return frame.activeVisits.some((visit) => visit.stepId === source || visit.stepId === target);
}

function handlesFor(source: string, target: string): { sourceHandle?: string; targetHandle?: string } {
  if (source === target) {
    return { sourceHandle: "loop-out", targetHandle: "loop-in" };
  }
  if (source === "R6" && target === "R1") {
    return { sourceHandle: "back-out", targetHandle: "back-in" };
  }
  if (source === "M1" && target === "V2") {
    return { sourceHandle: "skip-out", targetHandle: "skip-in" };
  }
  const from = FLOW_POSITIONS[source as StepId];
  const to = FLOW_POSITIONS[target as StepId];
  if (!from || !to) {
    return {};
  }
  if (from.x === to.x) {
    return from.y < to.y
      ? { sourceHandle: "down-out", targetHandle: "down-in" }
      : { sourceHandle: "up-out", targetHandle: "up-in" };
  }
  if (from.x < to.x) {
    return { sourceHandle: "out-right", targetHandle: "in-left" };
  }
  return { sourceHandle: "out-left", targetHandle: "in-right" };
}

function isSelected(frame: Frame, stepId: StepId, inspectId: StepId | null): boolean {
  if (inspectId) {
    return inspectId === stepId && frame.expanded;
  }
  return frame.expanded && frame.detail.stepId === stepId;
}

export function mapFlowNodes(frame: Frame, inspectId: StepId | null = null): MappedFlowNode[] {
  const groups: MappedFlowNode[] = FLOW_GROUPS.map((group) => ({
    id: group.id,
    type: "group",
    position: { x: group.x, y: group.y },
    draggable: false,
    selectable: false,
    connectable: false,
    focusable: false,
    zIndex: 0,
    data: { kind: "group", title: group.title, groupId: group.id },
    width: group.width,
    height: group.height,
    style: { width: group.width, height: group.height },
  }));

  const bands: MappedFlowNode[] = FLOW_BANDS.map((band) => ({
    id: band.id,
    type: "band",
    position: { x: band.x, y: band.y },
    draggable: false,
    selectable: false,
    connectable: false,
    focusable: false,
    zIndex: 0,
    data: { kind: "group", title: band.title, groupId: band.id },
    width: band.width,
    height: band.height,
    style: { width: band.width, height: band.height },
  }));

  const forkLabel =
    frame.status !== "ready" &&
    Boolean(nodeOf(frame, "T1")?.reachable) !== Boolean(nodeOf(frame, "R1")?.reachable)
      ? "单路"
      : "并行 / 单路";

  const notes: MappedFlowNode[] = FLOW_NOTES.map((note) => ({
    id: note.id,
    type: "note",
    position: { x: note.x, y: note.y },
    draggable: false,
    selectable: false,
    connectable: false,
    focusable: false,
    zIndex: 2,
    data: {
      kind: "note",
      text: note.id === "note-fork" ? forkLabel : note.text,
      tone: note.tone,
    },
    width: 1,
    height: 1,
    style: { width: 1, height: 1 },
  }));

  const online: MappedFlowNode[] = ONLINE_STEP_IDS.map((stepId) => {
    const node = nodeOf(frame, stepId);
    return {
      id: stepId,
      type: "step",
      position: FLOW_POSITIONS[stepId],
      draggable: false,
      selectable: true,
      connectable: false,
      focusable: false,
      zIndex: 4,
      data: {
        kind: "step",
        stepId,
        title: STEPS[stepId].title,
        status: nodeDisplayStatus(frame, node?.status ?? "pending", stepId),
        attempt: node?.attempt ?? 0,
        active: node?.status === "active" || frame.activeVisits.some((visit) => visit.stepId === stepId),
        selected: isSelected(frame, stepId, inspectId),
        reachable: Boolean(node?.reachable),
        disabled: frame.status === "ready",
        offline: false,
        intercepted: stepId === "V1" && Boolean(frame.teachingCompare),
        explanation: node?.explanation ?? "",
      },
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
      style: { width: NODE_WIDTH, height: NODE_HEIGHT },
    };
  });

  const offline: MappedFlowNode[] = OFFLINE_STEP_IDS.map((stepId) => ({
    id: stepId,
    type: "step",
    position: FLOW_POSITIONS[stepId],
    draggable: false,
    selectable: true,
    connectable: false,
    focusable: false,
    zIndex: 4,
    data: {
      kind: "step",
      stepId,
      title: STEPS[stepId].title,
      status: frame.detail.stepId === stepId || inspectId === stepId ? "done" : "pending",
      attempt: 0,
      active: false,
      selected: isSelected(frame, stepId, inspectId),
      reachable: frame.status !== "ready",
      disabled: frame.status === "ready",
      offline: true,
      intercepted: false,
      explanation: STEPS[stepId].explanation,
    },
    width: NODE_WIDTH,
    height: NODE_HEIGHT,
    style: { width: NODE_WIDTH, height: NODE_HEIGHT },
  }));

  const extents: MappedFlowNode[] = [
    {
      id: "fit-min",
      type: "note",
      position: { x: FIT_EXTENT.minX, y: FIT_EXTENT.minY },
      draggable: false,
      selectable: false,
      connectable: false,
      focusable: false,
      zIndex: 0,
      data: { kind: "note", text: "" },
      width: 12,
      height: 12,
      style: { width: 12, height: 12 },
    },
    {
      id: "fit-max",
      type: "note",
      position: { x: FIT_EXTENT.maxX, y: FIT_EXTENT.maxY },
      draggable: false,
      selectable: false,
      connectable: false,
      focusable: false,
      zIndex: 0,
      data: { kind: "note", text: "" },
      width: 12,
      height: 12,
      style: { width: 12, height: 12 },
    },
  ];

  return [...groups, ...bands, ...notes, ...extents, ...online, ...offline];
}

export function mapFlowEdges(frame: Frame): MappedFlowEdge[] {
  const edges: MappedFlowEdge[] = [];
  for (const source of ONLINE_STEP_IDS) {
    for (const target of CANONICAL_NEXT[source]) {
      const handles = handlesFor(source, target);
      const taken = visitTaken(frame, source, target);
      const key = `${source}-${target}`;
      edges.push({
        id: key,
        source,
        target,
        ...handles,
        type: "route",
        label: undefined,
        data: {
          taken,
          active: taken && edgeActive(frame, source, target) && frame.status === "playing" && !frame.scene.frozen,
          condition: edgeCondition(source, target),
          sourceKind: CONDITION_EDGES.has(key) ? "condition" : "main",
        },
      });
    }
  }
  for (let index = 0; index < OFFLINE_GROUP.steps.length - 1; index += 1) {
    const source = OFFLINE_GROUP.steps[index];
    const target = OFFLINE_GROUP.steps[index + 1];
    if (!source || !target) {
      continue;
    }
    edges.push({
      id: `${source}-${target}`,
      source,
      target,
      ...handlesFor(source, target),
      type: "route",
      data: {
        taken: frame.status !== "ready",
        active: false,
        condition: "离线准备在提问前完成",
        sourceKind: "source",
      },
    });
  }
  edges.push({
    id: "K3-R2",
    source: "K3",
    target: "R2",
    type: "route",
    sourceHandle: "up-out",
    targetHandle: "back-in",
    data: {
      taken: frame.status !== "ready",
      active: false,
      condition: edgeCondition("K3", "R2"),
      sourceKind: "source",
    },
  });
  edges.push({
    id: "K5-R4",
    source: "K5",
    target: "R4",
    type: "route",
    sourceHandle: "up-out",
    targetHandle: "back-in",
    data: {
      taken: frame.status !== "ready",
      active: false,
      condition: edgeCondition("K5", "R4"),
      sourceKind: "source",
    },
  });
  return edges;
}

export function parallelActiveIds(frame: Frame): string[] {
  return frame.activeVisits.map((visit) => visit.stepId);
}
