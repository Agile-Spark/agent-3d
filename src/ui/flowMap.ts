import { CANONICAL_NEXT, OFFLINE_GROUP } from "../content/chain";
import { OFFLINE_STEP_IDS, ONLINE_STEP_IDS, STEPS } from "../content/steps";
import type { Frame, OnlineStepId, StepId, VisitStatus } from "../types/contract";
import { businessNext, nodeOf, reachableOnline } from "./chainView";
import { FLOW_GROUPS, FLOW_PARENT, NODE_HEIGHT, NODE_WIDTH, relativePosition } from "./flowLayout";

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
  explanation: string;
}

export interface FlowGroupData extends Record<string, unknown> {
  kind: "group";
  title: string;
}

export type FlowNodeData = FlowStepData | FlowGroupData;

export interface MappedFlowNode {
  id: string;
  type: "group" | "step";
  position: { x: number; y: number };
  parentId?: string;
  extent?: "parent";
  draggable: false;
  selectable: boolean;
  connectable: false;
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
}

export interface MappedFlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  type: "smoothstep" | "loop" | "back";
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

function edgeCondition(source: string, target: string): string {
  return EDGE_CONDITIONS[`${source}-${target}`] ?? "按当前情景的已选路径继续";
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
  return businessNext(frame, source).includes(target) || frame.visits.some((visit) => visit.stepId === target && visit.startMs <= frame.playheadMs);
}

function edgeActive(frame: Frame, source: string, target: string): boolean {
  return frame.activeVisits.some((visit) => visit.stepId === source || visit.stepId === target);
}

function handlesFor(source: string, target: string): { sourceHandle?: string; targetHandle?: string; type: MappedFlowEdge["type"] } {
  if (source === target) {
    return { sourceHandle: "loop-out", targetHandle: "loop-in", type: "loop" };
  }
  if (source === "R6" && target === "R1") {
    return { sourceHandle: "back-out", targetHandle: "back-in", type: "back" };
  }
  if (source === "M1" && target === "V2") {
    return { sourceHandle: "skip-out", targetHandle: "skip-in", type: "back" };
  }
  if (source === "G4" && target === "G5") {
    return { sourceHandle: "down-out", targetHandle: "down-in", type: "smoothstep" };
  }
  return { type: "smoothstep" };
}

export function mapFlowNodes(frame: Frame): MappedFlowNode[] {
  const groups: MappedFlowNode[] = FLOW_GROUPS.map((group) => ({
    id: group.id,
    type: "group",
    position: { x: group.x, y: group.y },
    draggable: false,
    selectable: false,
    connectable: false,
    data: { kind: "group", title: group.title },
    width: group.width,
    height: group.height,
    style: { width: group.width, height: group.height },
  }));

  const online: MappedFlowNode[] = ONLINE_STEP_IDS.map((stepId) => {
    const node = nodeOf(frame, stepId);
    const selected = frame.detail.stepId === stepId && !frame.detail.blockedReason
      ? frame.focusVisitKey !== null || frame.expanded
      : frame.expanded && frame.detail.stepId === stepId;
    return {
      id: stepId,
      type: "step",
      position: relativePosition(stepId),
      parentId: FLOW_PARENT[stepId],
      extent: "parent",
      draggable: false,
      selectable: true,
      connectable: false,
      data: {
        kind: "step",
        stepId,
        title: STEPS[stepId].title,
        status: node?.status ?? "pending",
        attempt: node?.attempt ?? 0,
        active: node?.status === "active" || frame.activeVisits.some((visit) => visit.stepId === stepId),
        selected: Boolean(selected),
        reachable: Boolean(node?.reachable),
        disabled: frame.status === "ready",
        offline: false,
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
    position: relativePosition(stepId),
    parentId: FLOW_PARENT[stepId],
    extent: "parent",
    draggable: false,
    selectable: true,
    connectable: false,
    data: {
      kind: "step",
      stepId,
      title: STEPS[stepId].title,
      status: frame.detail.stepId === stepId ? "done" : "pending",
      attempt: 0,
      active: false,
      selected: frame.detail.stepId === stepId,
      reachable: frame.status !== "ready",
      disabled: frame.status === "ready",
      offline: true,
      explanation: STEPS[stepId].explanation,
    },
    width: NODE_WIDTH,
    height: NODE_HEIGHT,
    style: { width: NODE_WIDTH, height: NODE_HEIGHT },
  }));

  return [...groups, ...online, ...offline];
}

export function mapFlowEdges(frame: Frame): MappedFlowEdge[] {
  const edges: MappedFlowEdge[] = [];
  for (const source of ONLINE_STEP_IDS) {
    for (const target of CANONICAL_NEXT[source]) {
      const handles = handlesFor(source, target);
      const taken = visitTaken(frame, source, target);
      edges.push({
        id: `${source}-${target}`,
        source,
        target,
        ...handles,
        label: undefined,
        data: {
          taken,
          active: taken && edgeActive(frame, source, target) && frame.status === "playing" && !frame.scene.frozen,
          condition: edgeCondition(source, target),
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
      type: "smoothstep",
      data: {
        taken: frame.status !== "ready",
        active: false,
        condition: "离线准备在提问前完成",
      },
    });
  }
  edges.push({
    id: "K3-R2",
    source: "K3",
    target: "R2",
    type: "back",
    sourceHandle: "skip-out",
    targetHandle: "back-in",
    label: undefined,
    data: {
      taken: frame.status !== "ready",
      active: false,
      condition: edgeCondition("K3", "R2"),
    },
  });
  edges.push({
    id: "K5-R4",
    source: "K5",
    target: "R4",
    type: "back",
    sourceHandle: "skip-out",
    targetHandle: "back-in",
    label: undefined,
    data: {
      taken: frame.status !== "ready",
      active: false,
      condition: edgeCondition("K5", "R4"),
    },
  });
  return edges;
}

export function parallelActiveIds(frame: Frame): string[] {
  return frame.activeVisits.map((visit) => visit.stepId);
}
