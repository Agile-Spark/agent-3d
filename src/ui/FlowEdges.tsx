import { BaseEdge, EdgeLabelRenderer, type Edge, type EdgeProps } from "@xyflow/react";
import type { StepId } from "../types/contract";
import { FLOW_POSITIONS, NODE_HEIGHT, NODE_WIDTH } from "./flowLayout";
import type { FlowEdgeData, MappedFlowEdge } from "./flowMap";

export type CanvasEdge = Edge<FlowEdgeData, MappedFlowEdge["type"]>;

function edgeClass(data: FlowEdgeData | undefined): string {
  if (data?.sourceKind === "source") {
    return "flow-edge is-source";
  }
  if (data?.active) {
    return "flow-edge is-active";
  }
  if (data?.taken) {
    return "flow-edge is-taken";
  }
  if (data?.sourceKind === "condition") {
    return "flow-edge is-condition";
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

function polyline(points: readonly (readonly [number, number])[]): string {
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point[0]} ${point[1]}`).join(" ");
}

function routePoints(source: string, target: string): Array<[number, number]> {
  const from = FLOW_POSITIONS[source as StepId];
  const to = FLOW_POSITIONS[target as StepId];
  if (!from || !to) {
    return [];
  }
  const x = from.x;
  const y = from.y;
  const u = to.x;
  const v = to.y;
  const X = x + NODE_WIDTH / 2;
  const Y = y + NODE_HEIGHT / 2;
  const U = u + NODE_WIDTH / 2;
  const V = v + NODE_HEIGHT / 2;
  const key = `${source}-${target}`;
  const routes: Record<string, Array<[number, number]>> = {
    "P4-T1": [
      [x + NODE_WIDTH, Y],
      [1055, Y],
      [1055, V],
      [u + NODE_WIDTH, V],
    ],
    "P4-R1": [
      [x + NODE_WIDTH, Y],
      [1055, Y],
      [1055, V],
      [u + NODE_WIDTH, V],
    ],
    "T2-M1": [
      [X, y + NODE_HEIGHT],
      [X, 199],
      [25, 199],
      [25, v + 39],
      [u, v + 39],
    ],
    "T3-M1": [
      [X, y],
      [X, 98],
      [9, 98],
      [9, v + 12],
      [u, v + 12],
    ],
    "T4-M1": [
      [x, Y],
      [17, Y],
      [17, v + 26],
      [u, v + 26],
    ],
    "T3-T3": [
      [X - 14, y],
      [X - 14, 111],
      [X - 44, 111],
      [X - 44, y],
    ],
    "R6-R1": [
      [X, y + NODE_HEIGHT],
      [X, 298],
      [U, 298],
      [U, v + NODE_HEIGHT],
    ],
    "M1-M4": [
      [x + NODE_WIDTH - 15, y + NODE_HEIGHT],
      [x + NODE_WIDTH - 15, 310],
      [U, 310],
      [U, v],
    ],
    "M1-V2": [
      [x + 14, y + NODE_HEIGHT],
      [x + 14, 304],
      [7, 304],
      [7, 602],
      [U, 602],
      [U, v + NODE_HEIGHT],
    ],
    "M4-G1": [
      [X, y + NODE_HEIGHT],
      [X, 398],
      [U, 398],
      [U, v],
    ],
    "G8-V1": [
      [X, y + NODE_HEIGHT],
      [X, v],
    ],
    "K3-R2": [
      [X, y],
      [U, v + NODE_HEIGHT],
    ],
    "K5-R4": [
      [X, y],
      [U, v + NODE_HEIGHT],
    ],
  };
  if (routes[key]) {
    return routes[key];
  }
  if (x === u) {
    return [
      [X, y + NODE_HEIGHT],
      [U, v],
    ];
  }
  if (x < u) {
    return [
      [x + NODE_WIDTH, Y],
      [u, V],
    ];
  }
  return [
    [x, Y],
    [u + NODE_WIDTH, V],
  ];
}

export function RouteEdge(props: EdgeProps<CanvasEdge>) {
  const points = routePoints(props.source, props.target);
  const path = points.length > 0 ? polyline(points) : `M ${props.sourceX} ${props.sourceY} L ${props.targetX} ${props.targetY}`;
  const mid = points[Math.floor(points.length / 2)] ?? [props.sourceX, props.sourceY];
  const caption = edgeCaption(props.label);
  return (
    <>
      <BaseEdge
        id={props.id}
        path={path}
        className={edgeClass(props.data)}
        markerEnd={props.markerEnd}
      />
      <EdgeCaption label={caption} x={mid[0]} y={mid[1] - 8} />
    </>
  );
}

export function SmoothEdge(props: EdgeProps<CanvasEdge>) {
  return <RouteEdge {...props} />;
}

export function LoopEdge(props: EdgeProps<CanvasEdge>) {
  return <RouteEdge {...props} />;
}

export function BackEdge(props: EdgeProps<CanvasEdge>) {
  return <RouteEdge {...props} />;
}
