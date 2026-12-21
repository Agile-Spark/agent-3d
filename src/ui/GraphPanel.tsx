import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
  type Node,
  type NodeMouseHandler,
  type OnNodesChange,
} from "@xyflow/react";
import { isOfflineStep, isOnlineStep } from "../content/chain";
import type { Frame, PlayerCommand, StepId } from "../types/contract";
import { RouteEdge } from "./FlowEdges";
import { BandNode, GroupNode, NoteNode, StepNode } from "./FlowNodes";
import { mapFlowEdges, mapFlowNodes, type FlowNodeData } from "./flowMap";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
  inspectId: StepId | null;
}

type CanvasNode = Node<FlowNodeData, "step" | "group" | "note" | "band">;

const nodeTypes = {
  step: StepNode,
  group: GroupNode,
  note: NoteNode,
  band: BandNode,
};

const edgeTypes = {
  route: RouteEdge,
};

const ariaLabelConfig = {
  "node.a11yDescription.default": "按 Enter 或空格查看该节点详情。节点位置已锁定，不能拖动或删除。",
  "node.a11yDescription.keyboardDisabled": "按 Enter 或空格查看该节点详情。节点位置已锁定，不能拖动或删除。",
  "node.a11yDescription.ariaLiveMessage": ({ direction, x, y }: { direction: string; x: number; y: number }) =>
    `已将节点向${direction}移动到 ${Math.round(x)}、${Math.round(y)}。本演示锁定布局，此操作不会改图。`,
  "edge.a11yDescription.default": "流程连线，只读展示。",
};

function visualStamp(frame: Frame, inspectId: StepId | null): string {
  return [
    frame.runId,
    frame.playheadMs,
    frame.status,
    frame.expanded ? "1" : "0",
    frame.focusVisitKey ?? "",
    frame.detail.stepId ?? "",
    inspectId ?? "",
    frame.scenarioId,
    frame.activeVisits.map((visit) => `${visit.stepId}:${visit.attempt}:${visit.status}`).join(","),
  ].join("|");
}

function Canvas({ frame, dispatch, inspectId }: Props) {
  const { fitView, zoomIn, zoomOut, getZoom, getViewport, setViewport } = useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const [measuredById, setMeasuredById] = useState<Record<string, { width: number; height: number }>>(
    {},
  );
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLDivElement>(null);
  const lastInspect = useRef<StepId | null>(null);
  const stamp = visualStamp(frame, inspectId);

  const nodes = useMemo<CanvasNode[]>(
    () =>
      mapFlowNodes(frame, inspectId).map((node) => {
        const measured = measuredById[node.id];
        return {
          ...node,
          data: node.data as FlowNodeData,
          focusable: node.focusable,
          zIndex: node.zIndex,
          tabIndex: node.focusable ? 0 : -1,
          ...(measured ? { measured } : {}),
        };
      }),
    // stamp captures the visible Frame fields; measured sizes are applied after React Flow measures.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stamp, measuredById],
  );
  const edges = useMemo(
    () =>
      mapFlowEdges(frame).map((edge) => ({
        ...edge,
        markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 },
        animated: false,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stamp],
  );

  const onNodesChange = useCallback<OnNodesChange<CanvasNode>>((changes) => {
    setMeasuredById((previous) => {
      let next = previous;
      for (const change of changes) {
        if (change.type !== "dimensions" || !change.dimensions) {
          continue;
        }
        const current = next[change.id];
        if (
          current?.width === change.dimensions.width &&
          current?.height === change.dimensions.height
        ) {
          continue;
        }
        if (next === previous) {
          next = { ...previous };
        }
        next[change.id] = change.dimensions;
      }
      return next;
    });
  }, []);

  const fitCanvas = useCallback(() => {
    void fitView({
      padding: 0.12,
      duration: 0,
      minZoom: 0.2,
      maxZoom: 1.6,
    }).then(() => {
      setZoom(getZoom());
    });
  }, [fitView, getZoom]);

  useEffect(() => {
    if (!nodesInitialized) {
      return;
    }
    fitCanvas();
  }, [fitCanvas, frame.runId, nodesInitialized]);

  useEffect(() => {
    const onResize = () => {
      fitCanvas();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [fitCanvas]);

  const panNodeIntoView = useCallback((id: StepId) => {
    const button = canvasRef.current?.querySelector<HTMLButtonElement>(`[data-focus-id="${id}"]`);
    const viewport = canvasRef.current?.querySelector(".react-flow")?.getBoundingClientRect();
    const rect = button?.getBoundingClientRect();
    if (!button || !viewport || !rect) {
      return;
    }
    const dx =
      rect.left < viewport.left + 6
        ? viewport.left + 6 - rect.left
        : rect.right > viewport.right - 6
          ? viewport.right - 6 - rect.right
          : 0;
    const dy =
      rect.top < viewport.top + 6
        ? viewport.top + 6 - rect.top
        : rect.bottom > viewport.bottom - 6
          ? viewport.bottom - 6 - rect.bottom
          : 0;
    if (dx !== 0 || dy !== 0) {
      const current = getViewport();
      void setViewport({ ...current, x: current.x + dx, y: current.y + dy }, { duration: 0 });
    }
  }, [getViewport, setViewport]);

  useEffect(() => {
    if (frame.expanded && inspectId) {
      lastInspect.current = inspectId;
      panNodeIntoView(inspectId);
      return;
    }
    if (!frame.expanded && lastInspect.current) {
      const id = lastInspect.current;
      lastInspect.current = null;
      const button = canvasRef.current?.querySelector<HTMLButtonElement>(`[data-focus-id="${id}"]`);
      button?.focus({ preventScroll: true });
      panNodeIntoView(id);
    }
  }, [frame.expanded, inspectId, panNodeIntoView]);

  const onNodeClick = useCallback<NodeMouseHandler>(
    (_event, node) => {
      if (frame.status === "ready" || node.type !== "step") {
        return;
      }
      const stepId = node.id;
      if (isOnlineStep(stepId)) {
        dispatch({ type: "selectNode", stepId });
        return;
      }
      if (isOfflineStep(stepId)) {
        dispatch({ type: "selectOffline", stepId });
      }
    },
    [dispatch, frame.status],
  );

  return (
    <section className="workspace-pane" aria-label="只读工作流画布">
      <div className="flow-toolbar">
        <div className="flow-legend">
          <strong>工作流拓扑</strong>
          <span className="sample is-main" />
          主路径
          <span className="sample is-condition" />
          条件
          <span className="sample is-taken" />
          已走
          <span className="sample is-active" />
          活动
          <span className="sample is-source" />
          知识来源
        </div>
        <div className="flow-view-tools">
          <button type="button" aria-label="缩小画布" onClick={() => { void zoomOut({ duration: 0 }).then(() => setZoom(getZoom())); }}>
            −
          </button>
          <output aria-label="缩放比例">{Math.round(zoom * 100)}%</output>
          <button type="button" aria-label="放大画布" onClick={() => { void zoomIn({ duration: 0 }).then(() => setZoom(getZoom())); }}>
            ＋
          </button>
          <button type="button" onClick={fitCanvas}>
            适应画布
          </button>
        </div>
      </div>
      <div className="flow-canvas" ref={canvasRef} role="application" aria-label="完整流程画布">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onNodeClick={onNodeClick}
          onMove={(_event, viewport) => setZoom(viewport.zoom)}
          nodesDraggable={false}
          nodesConnectable={false}
          nodesFocusable={frame.status !== "ready"}
          edgesFocusable={false}
          elementsSelectable
          edgesReconnectable={false}
          deleteKeyCode={null}
          panOnDrag
          panOnScroll={false}
          zoomOnScroll
          zoomOnPinch
          zoomOnDoubleClick={false}
          preventScrolling
          minZoom={0.2}
          maxZoom={1.6}
          fitView
          fitViewOptions={{ padding: 0.12 }}
          proOptions={{ hideAttribution: false }}
          ariaLabelConfig={ariaLabelConfig}
          defaultEdgeOptions={{ animated: false }}
        >
          <Background gap={16} size={1} color="#d5dde8" />
        </ReactFlow>
      </div>
    </section>
  );
}

export function GraphPanel({ frame, dispatch, inspectId }: Props) {
  return (
    <ReactFlowProvider>
      <Canvas frame={frame} dispatch={dispatch} inspectId={inspectId} />
    </ReactFlowProvider>
  );
}
