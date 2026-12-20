import {
  BaseEdge,
  EdgeLabelRenderer,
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

function EdgeCaption({
  label,
  x,
  y,
}: {
  label?: string;
  x: number;
  y: number;
}) {
  if (!label) {
    return null;
  }
  return (
    <EdgeLabelRenderer>
      <div
        className="flow-edge-caption"
        style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
      >
        {label}
      </div>
    </EdgeLabelRenderer>
  );
}

function edgeCaption(label: CanvasEdge["label"]): string | undefined {
  return typeof label === "string" ? label : undefined;
}

export function SmoothEdge(props: EdgeProps<CanvasEdge>) {
  const [path, labelX, labelY] = getSmoothStepPath(props);
  return (
    <>
      <BaseEdge
        id={props.id}
        path={path}
        className={edgeClass(props.data)}
        markerEnd={props.markerEnd}
      />
      <EdgeCaption label={edgeCaption(props.label)} x={labelX} y={labelY} />
    </>
  );
}

export function LoopEdge(props: EdgeProps<CanvasEdge>) {
  const { sourceX, sourceY, targetX, targetY } = props;
  const path = `M ${sourceX} ${sourceY} C ${sourceX + 36} ${sourceY - 42}, ${targetX - 36} ${targetY - 42}, ${targetX} ${targetY}`;
  return (
    <>
      <BaseEdge
        id={props.id}
        path={path}
        className={edgeClass(props.data)}
        markerEnd={props.markerEnd}
      />
      <EdgeCaption label={edgeCaption(props.label)} x={(sourceX + targetX) / 2} y={sourceY - 36} />
    </>
  );
}

export function BackEdge(props: EdgeProps<CanvasEdge>) {
  const [path, labelX, labelY] = getSmoothStepPath({
    ...props,
    borderRadius: 12,
    offset: 28,
  });
  const caption = edgeCaption(props.label);
  const captionY = caption === "知识来源" ? (props.sourceY + props.targetY) / 2 : labelY;
  return (
    <>
      <BaseEdge
        id={props.id}
        path={path}
        className={edgeClass(props.data)}
        markerEnd={props.markerEnd}
      />
      <EdgeCaption label={caption} x={labelX} y={captionY} />
    </>
  );
}
