import {
  BaseEdge,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from "@xyflow/react";
import type { FlowEdgeData, MappedFlowEdge } from "./flowMap";

export type CanvasEdge = Edge<FlowEdgeData, MappedFlowEdge["type"]>;

function edgeClass(data: FlowEdgeData | undefined): string {
  if (data?.active) {
    return "flow-edge is-active";
  }
  if (data?.taken) {
    return "flow-edge is-taken";
  }
  return "flow-edge is-idle";
}

export function SmoothEdge(props: EdgeProps<CanvasEdge>) {
  const [path, labelX, labelY] = getSmoothStepPath(props);
  return (
    <BaseEdge
      id={props.id}
      path={path}
      labelX={labelX}
      labelY={labelY}
      label={props.label}
      className={edgeClass(props.data)}
      markerEnd={props.markerEnd}
    />
  );
}

export function LoopEdge(props: EdgeProps<CanvasEdge>) {
  const { sourceX, sourceY, targetX, targetY } = props;
  const path = `M ${sourceX} ${sourceY} C ${sourceX + 36} ${sourceY - 42}, ${targetX - 36} ${targetY - 42}, ${targetX} ${targetY}`;
  return (
    <BaseEdge
      id={props.id}
      path={path}
      label={props.label}
      className={edgeClass(props.data)}
      markerEnd={props.markerEnd}
    />
  );
}

export function BackEdge(props: EdgeProps<CanvasEdge>) {
  const [path, labelX, labelY] = getSmoothStepPath({
    ...props,
    borderRadius: 12,
    offset: 28,
  });
  return (
    <BaseEdge
      id={props.id}
      path={path}
      labelX={labelX}
      labelY={labelY}
      label={props.label}
      className={edgeClass(props.data)}
      markerEnd={props.markerEnd}
    />
  );
}
