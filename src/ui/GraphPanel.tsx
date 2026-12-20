import { useCallback, useEffect, useMemo, useState } from "react";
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
import type { Frame, PlayerCommand } from "../types/contract";
import { BackEdge, LoopEdge, SmoothEdge } from "./FlowEdges";
import { GroupNode, StepNode } from "./FlowNodes";
import { mapFlowEdges, mapFlowNodes, type FlowNodeData } from "./flowMap";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
}

type CanvasNode = Node<FlowNodeData, "step" | "group">;

const nodeTypes = {
  step: StepNode,
  group: GroupNode,
};

const edgeTypes = {
  smoothstep: SmoothEdge,
  loop: LoopEdge,
  back: BackEdge,
};

const ariaLabelConfig = {
  "node.a11yDescription.default": "按 Enter 或空格查看该节点详情。节点位置已锁定，不能拖动或删除。",
  "node.a11yDescription.keyboardDisabled": "按 Enter 或空格查看该节点详情。节点位置已锁定，不能拖动或删除。",
  "node.a11yDescription.ariaLiveMessage": ({ direction, x, y }: { direction: string; x: number; y: number }) =>
    `已将节点向${direction}移动到 ${Math.round(x)}、${Math.round(y)}。本演示锁定布局，此操作不会改图。`,
  "edge.a11yDescription.default": "流程连线，只读展示。",
};

function visualStamp(frame: Frame): string {
  return [
    frame.runId,
    frame.playheadMs,
    frame.status,
    frame.expanded ? "1" : "0",
    frame.focusVisitKey ?? "",
    frame.detail.stepId ?? "",
    frame.scenarioId,
    frame.activeVisits.map((visit) => `${visit.stepId}:${visit.attempt}:${visit.status}`).join(","),
  ].join("|");
}

function Canvas({ frame, dispatch }: Props) {
  const { fitView } = useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const [measuredById, setMeasuredById] = useState<Record<string, { width: number; height: number }>>(
    {},
  );
  const stamp = visualStamp(frame);

  const nodes = useMemo<CanvasNode[]>(
    () =>
      mapFlowNodes(frame).map((node) => {
        const measured = measuredById[node.id];
        return {
          ...node,
          data: node.data as FlowNodeData,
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
        markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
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
    void fitView({ padding: 0.16, duration: 0 });
  }, [fitView]);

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
    <div className="flow-canvas" role="application" aria-label="完整流程画布">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onNodeClick={onNodeClick}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable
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
        fitViewOptions={{ padding: 0.16 }}
        proOptions={{ hideAttribution: false }}
        ariaLabelConfig={ariaLabelConfig}
        defaultEdgeOptions={{ animated: false }}
      >
        <Background gap={16} size={1} color="#d2dcdb" />
      </ReactFlow>
      <button type="button" className="fit-view-btn" onClick={fitCanvas}>
        适应画布
      </button>
    </div>
  );
}

export function GraphPanel({ frame, dispatch }: Props) {
  return (
    <ReactFlowProvider>
      <Canvas frame={frame} dispatch={dispatch} />
    </ReactFlowProvider>
  );
}
