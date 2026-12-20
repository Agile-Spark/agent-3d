import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { statusGlyph } from "./chainView";
import { statusLabel } from "./format";
import type { FlowGroupData, FlowStepData } from "./flowMap";

export type StepFlowNode = Node<FlowStepData, "step">;
export type GroupFlowNode = Node<FlowGroupData, "group">;

export function StepNode({ data }: NodeProps<StepFlowNode>) {
  return (
    <div
      className={`flow-node status-${data.status} ${data.active ? "is-active" : ""} ${data.selected ? "is-focus" : ""} ${data.offline ? "is-offline" : ""}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <Handle type="target" position={Position.Top} id="loop-in" />
      <Handle type="target" position={Position.Bottom} id="back-in" />
      <Handle type="target" position={Position.Top} id="down-in" />
      <Handle type="target" position={Position.Bottom} id="skip-in" />
      <button
        type="button"
        className="flow-node-button"
        data-focus-id={data.stepId}
        disabled={data.disabled}
        aria-pressed={data.selected}
        aria-label={`${data.stepId} ${data.title}，${statusLabel(data.status)}`}
      >
        <i>{data.stepId}</i>
        <b>{data.title}</b>
        <small>
          {statusGlyph(data.status)} {statusLabel(data.status)}
          {data.attempt > 1 ? ` · 第${data.attempt}次` : ""}
        </small>
      </button>
      <Handle type="source" position={Position.Right} id="out" />
      <Handle type="source" position={Position.Top} id="loop-out" />
      <Handle type="source" position={Position.Top} id="up-out" />
      <Handle type="source" position={Position.Bottom} id="back-out" />
      <Handle type="source" position={Position.Bottom} id="down-out" />
      <Handle type="source" position={Position.Bottom} id="skip-out" />
    </div>
  );
}

export function GroupNode({ data }: NodeProps<GroupFlowNode>) {
  return <div className="flow-group-label">{data.title}</div>;
}
