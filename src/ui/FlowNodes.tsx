import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { statusGlyph } from "./chainView";
import { statusLabel } from "./format";
import type { FlowGroupData, FlowNoteData, FlowStepData } from "./flowMap";

export type StepFlowNode = Node<FlowStepData, "step">;
export type GroupFlowNode = Node<FlowGroupData, "group">;
export type NoteFlowNode = Node<FlowNoteData, "note">;

function statusText(data: FlowStepData): string {
  if (data.offline) {
    return "离线";
  }
  if (data.status === "pending") {
    return "待执行";
  }
  if (data.status === "waiting") {
    return "待补充";
  }
  if (data.status === "blocked") {
    return "阻断";
  }
  if (data.intercepted || (data.stepId === "V1" && data.status === "failed")) {
    return "拦截";
  }
  return statusLabel(data.status);
}

export function StepNode({ data }: NodeProps<StepFlowNode>) {
  const long = data.title.length >= 6;
  return (
    <div
      className={`flow-node status-${data.status} ${data.active ? "is-active" : ""} ${data.selected ? "is-focus" : ""} ${data.offline ? "is-offline" : ""}`}
    >
      <Handle type="target" position={Position.Left} id="in-left" />
      <Handle type="target" position={Position.Right} id="in-right" />
      <Handle type="target" position={Position.Top} id="loop-in" />
      <Handle type="target" position={Position.Top} id="up-in" />
      <Handle type="target" position={Position.Top} id="down-in" />
      <Handle type="target" position={Position.Bottom} id="back-in" />
      <Handle type="target" position={Position.Bottom} id="skip-in" />
      <button
        type="button"
        className="flow-node-button"
        data-focus-id={data.stepId}
        disabled={data.disabled}
        aria-pressed={data.selected}
        aria-label={`${data.stepId} ${data.title}，${statusText(data)}${data.attempt > 1 ? `，第${data.attempt}次` : ""}`}
        tabIndex={data.disabled ? -1 : 0}
      >
        <span className="flow-node-line">
          <i>{data.stepId}</i>
          <small>
            {data.offline ? "▣" : statusGlyph(data.intercepted ? "failed" : data.status)} {statusText(data)}
            {data.attempt > 1 ? ` ·${data.attempt}次` : ""}
          </small>
        </span>
        <b className={long || data.attempt > 1 ? "is-long" : ""}>{data.title}</b>
      </button>
      <Handle type="source" position={Position.Right} id="out-right" />
      <Handle type="source" position={Position.Left} id="out-left" />
      <Handle type="source" position={Position.Top} id="loop-out" />
      <Handle type="source" position={Position.Top} id="up-out" />
      <Handle type="source" position={Position.Bottom} id="back-out" />
      <Handle type="source" position={Position.Bottom} id="down-out" />
      <Handle type="source" position={Position.Bottom} id="skip-out" />
    </div>
  );
}

export function GroupNode({ data }: NodeProps<GroupFlowNode>) {
  return <div className={`flow-group-label tone-${data.groupId}`}>{data.title}</div>;
}

export function BandNode() {
  return <div className="flow-band" aria-hidden="true" />;
}

export function NoteNode({ data }: NodeProps<NoteFlowNode>) {
  return (
    <div className={`flow-note ${data.tone ? `is-${data.tone}` : ""}`} aria-hidden="true">
      {data.text}
    </div>
  );
}
