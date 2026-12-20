import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeMouseHandler,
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

function Canvas({ frame, dispatch }: Props) {
  const { fitView } = useReactFlow();
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const nodes = useMemo(
    () =>
      mapFlowNodes(frame).map((node) => ({
        ...node,
        data: node.data as FlowNodeData,
      })),
    [frame],
  );
  const edges = useMemo(
    () =>
      mapFlowEdges(frame).map((edge) => ({
        ...edge,
        markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
        animated: false,
      })),
    [frame],
  );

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

  const animateViewport = frame.status === "playing" && !frame.scene.frozen && !reducedMotion;

  return (
    <div className="flow-canvas" role="application" aria-label="完整流程画布">
      <div className="flow-toolbar">
        <strong>完整流程 · 32 个在线节点</strong>
        <span>03A 与 03B 可并行。旁路 K1–K5 不计入在线播放。</span>
        <button
          type="button"
          onClick={() => {
            void fitView({ padding: 0.08, duration: animateViewport ? 200 : 0 });
          }}
        >
          适应画布
        </button>
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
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
        fitViewOptions={{ padding: 0.08 }}
        proOptions={{ hideAttribution: false }}
        ariaLabelConfig={ariaLabelConfig}
        defaultEdgeOptions={{ animated: false }}
      >
        <Background gap={16} size={1} color="#d2dcdb" />
        <Controls showInteractive={false} fitViewOptions={{ padding: 0.08, duration: 0 }} />
      </ReactFlow>
    </div>
  );
}

export function GraphPanel({ frame, dispatch }: Props) {
  return (
    <section className="stage panel" tabIndex={-1} aria-label="执行图谱">
      {frame.controls.canSupplement ? (
        <div className="bar" role="status">
          请提供出差申请编号
          <button type="button" className="back" onClick={() => dispatch({ type: "supplement" })}>
            补充 TR-042
          </button>
        </div>
      ) : null}
      {frame.activeVisits.length > 1 ? (
        <p className="parallel-note">
          并行活动：{frame.activeVisits.map((visit) => `${visit.stepId} ${visit.title}`).join(" ｜ ")}
        </p>
      ) : null}
      {frame.status !== "ready" ? (
        <p className="narration" aria-live="polite">
          {frame.narration}
        </p>
      ) : (
        <p className="narration">选择情景后发送并演示。画布展示完整流程，发送前节点不可定位。</p>
      )}
      <ReactFlowProvider>
        <Canvas key={frame.runId} frame={frame} dispatch={dispatch} />
      </ReactFlowProvider>
    </section>
  );
}
