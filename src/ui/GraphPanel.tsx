import { useLayoutEffect, useRef, useState } from "react";
import { CHAIN_GROUPS, LANE_STEPS, NODE_SPECS, OFFLINE_GROUP, isOnlineStep } from "../content/chain";
import type { EvidenceView, Frame, OnlineStepId, PlayerCommand, StepId } from "../types/contract";
import {
  businessNext, businessPrev, currentGroupId, factValue, groupStatus, neighborKey,
  nodeOf, statusGlyph, toolTerminal,
} from "./chainView";
import { statusLabel } from "./format";
import { NodeInterior } from "./NodeInterior";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
}

export function GraphPanel({ frame, dispatch }: Props) {
  const stageRef = useRef<HTMLElement>(null);
  const origin = useRef<{ id: StepId; top: number } | null>(null);
  const skipInsideFocus = useRef(false);
  const [group, setGroup] = useState<string | null>(null);
  const inside = frame.expanded || Boolean(frame.inspection);
  const inspectId = inside ? frame.detail.stepId : null;
  const activeGroup = group ?? currentGroupId(frame);
  const source = frame.visits.find((visit) => frame.highlightPath.includes(visit.key));
  const local = frame.inspection?.mode ?? frame.evidence?.claimId;

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (local) {
      const trigger = document.activeElement;
      const top = window.scrollY;
      stage.querySelector<HTMLElement>(".evidence-banner, .principle-bar")?.focus({ preventScroll: true });
      stage.scrollIntoView({ block: "start" });
      return () => {
        if (trigger instanceof HTMLElement && trigger.isConnected) {
          trigger.focus({ preventScroll: true });
          skipInsideFocus.current = true;
        }
        window.scrollTo(0, top);
      };
    }
    if (inside) {
      if (skipInsideFocus.current) {
        skipInsideFocus.current = false;
        return;
      }
      const back = stage.querySelector<HTMLElement>(".bar.inside .back, .principle-bar, .evidence-banner");
      (back ?? stage).focus({ preventScroll: true });
    } else if (origin.current) {
      const { id, top } = origin.current;
      stage.querySelector<HTMLElement>(`.all-nodes [data-focus-id="${id}"]`)?.focus({ preventScroll: true });
      window.scrollTo(0, top);
      origin.current = null;
    }
  }, [inside, local]);

  function enterNode(id: StepId, visitKey?: string) {
    setGroup(null);
    if (!inside) origin.current = { id, top: window.scrollY };
    if (isOnlineStep(id)) {
      dispatch({ type: "selectNode", stepId: id, visitKey });
    } else {
      dispatch({ type: "openOffline", stepId: id });
    }
    if (!inside) stageRef.current?.scrollIntoView({ block: "nearest" });
  }

  function backToOverview() {
    setGroup(null);
    if (frame.inspection) dispatch({ type: "closeInspection" });
    dispatch({ type: "setExpanded", expanded: false });
  }

  return (
    <section ref={stageRef} className="stage panel" tabIndex={-1} aria-label="执行图谱">
      <div className="intro-strip">
        <div><span>问题</span><strong>{frame.question}</strong></div>
        <div>
          <span>回复溯源</span>
          {frame.claims.length === 0 ? <em>交付后可点断言追查来源</em> : frame.claims.map((claim) => (
            <button key={claim.id} type="button" className="linkish"
              onClick={() => dispatch({ type: "selectClaim", claimId: claim.id })}>{claim.label}</button>
          ))}
        </div>
      </div>
      <nav className={`panorama ${inside ? "is-mini" : ""}`} aria-label="全链路，选择分组或节点">
        <FlowEdges frame={frame} />
        {CHAIN_GROUPS.map((item) => {
          const status = groupStatus(frame, item.id);
          const focused = source ? item.steps.includes(source.stepId) : (inside || group) && activeGroup === item.id;
          const active = frame.activeVisits.find((visit) => item.steps.includes(visit.stepId));
          const fact = item.id === "T" ? factValue(frame, "A.status")
            : item.id === "R" ? factValue(frame, "B.limit") : item.id === "M" ? factValue(frame, "C.formula") : null;
          return (
            <button key={item.id} type="button" data-focus-id={item.firstStep}
              className={`group-card lane-${item.id} ${focused ? "is-focus" : ""} status-${status}`}
              disabled={frame.status === "ready"} aria-pressed={group === item.id}
              onClick={() => setGroup(group === item.id ? null : item.id)}>
              <i>{item.code}</i><b>{item.title}</b>
              <small>{statusGlyph(status)} {active ? `${active.stepId} ${active.title}` : fact ? `${fact}${item.id === "T" ? "" : " 元/晚"}` : status === "pending" ? item.summary : statusLabel(status)}</small>
              {active && <span className="progress" style={{ transform: `scaleX(${active.localProgress})` }} />}
            </button>
          );
        })}
      </nav>
      {frame.controls.canSupplement && (
        <div className="bar" role="status">请提供出差申请编号
          <button type="button" className="back" onClick={() => dispatch({ type: "supplement" })}>补充 TR-042</button>
        </div>
      )}
      {group && <div className="group-preview">
        <LaneNav id={group} frame={frame} focus={inspectId} onEnter={enterNode} />
        <button type="button" className="linkish" onClick={() => setGroup(null)}>收起分组</button>
      </div>}
      {frame.evidence && source ? (
        <EvidenceCard key={frame.evidence.claimId} frame={frame} dispatch={dispatch} evidence={frame.evidence} stepId={source.stepId} />
      ) : frame.detail.blockedReason ? (
        <div className="bar" role="status">{frame.detail.blockedReason}<button type="button" className="back" onClick={backToOverview}>返回全景</button></div>
      ) : inside ? (
        <>
          <div className="bar inside">
            <button type="button" className="back" onClick={backToOverview}>↖ 返回全景</button>
            <span>沿上下游查看因果关系，底部单步按时间移动。</span>
          </div>
          {!group && <LaneNav id={currentGroupId(frame)} frame={frame} focus={inspectId} onEnter={enterNode} />}
          {inspectId && <NodeInterior frame={frame} dispatch={dispatch} stepId={inspectId} />}
          {inspectId && isOnlineStep(inspectId) && !frame.inspection && (
            <NeighborBar frame={frame} stepId={inspectId} onEnter={enterNode} />
          )}
        </>
      ) : frame.detail.stepId && (
        <div className="auto-lens">
          <NodeInterior frame={frame} dispatch={dispatch} stepId={frame.detail.stepId} />
          <button type="button" className="linkish" onClick={() => dispatch({ type: "setExpanded", expanded: true })}>展开当前节点 →</button>
        </div>
      )}
      {frame.activeVisits.length > 1 && <p className="parallel-note">并行活动：{frame.activeVisits.map((visit) => `${visit.stepId} ${visit.title}`).join(" ｜ ")}</p>}
      {frame.status !== "ready" && !frame.evidence && <p className="narration" aria-live="polite">{frame.narration}</p>}
      {!inside && <>
        <div className="bar"><strong>全景 · 32 个在线节点</strong><span>点分组查看节点链，点编号进入内部。03A 与 03B 可并行，离线建库不计入主链。</span></div>
        <div className="all-nodes">
          {[...CHAIN_GROUPS, OFFLINE_GROUP].map((item) => (
            <LaneNav key={item.id} id={item.id} frame={frame} focus={source?.stepId ?? null} onEnter={enterNode} />
          ))}
        </div>
      </>}
    </section>
  );
}

function LaneNav({ id, frame, focus, onEnter }: {
  id: string;
  frame: Frame;
  focus: StepId | null;
  onEnter: (id: StepId) => void;
}) {
  const spec = id === "K" ? OFFLINE_GROUP : CHAIN_GROUPS.find((item) => item.id === id);
  return (
    <nav key={id} className={`lane lane-${id}`} aria-label={spec?.title}>
      <strong>{spec?.code} {spec?.title}</strong>
      <div className="chain">
        {LANE_STEPS[id].map((stepId) => {
          const node = isOnlineStep(stepId) ? nodeOf(frame, stepId) : null;
          const focused = focus === stepId;
          return (
            <button key={stepId} type="button" data-focus-id={stepId}
              className={`node-chip status-${node?.status ?? "pending"} ${focused ? "is-focus" : ""}`}
              disabled={frame.status === "ready"} onClick={() => onEnter(stepId)}>
              <i>{stepId}</i> {NODE_SPECS[stepId].title}
              {node && node.status !== "pending" && (
                <small>{statusGlyph(node.status)} {statusLabel(node.status)}{node.attempt > 1 && ` · 第${node.attempt}次`}</small>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function FlowEdges({ frame }: { frame: Frame }) {
  const tool = toolTerminal(frame)?.stepId ?? "T4";
  const edges: [OnlineStepId, OnlineStepId, string][] = [
    ["I3", "P1", "M176 100H220"],
    ["P4", "T1", "M376 100H390Q400 100 400 90V60Q400 50 410 50H420"],
    ["P4", "R1", "M376 100H390Q400 100 400 110V140Q400 150 410 150H420"],
    [tool, "M1", "M576 50H590Q600 50 600 60V90Q600 100 610 100H620"],
    ["R6", "M1", "M576 150H590Q600 150 600 140V110Q600 100 610 100H620"],
    ["M4", "G1", "M776 100H820"],
    ["G8", "V1", "M976 100H1020"],
  ];
  if (nodeOf(frame, "M1")?.reachable && !nodeOf(frame, "M4")?.reachable) {
    edges.push(["M1", "V2", "M700 150V178H1100V152"]);
  }
  return (
    <svg className="panorama-edges" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
      <defs><marker id="arrow" markerWidth="5" markerHeight="6" refX="4.5" refY="3" orient="auto"><path d="M0 0L5 3 0 6Z" fill="#608284" /></marker></defs>
      {edges.map(([from, to, d]) => {
        const a = nodeOf(frame, from);
        const b = nodeOf(frame, to);
        const enabled = a?.reachable && b?.reachable && businessNext(frame, from).includes(to);
        const visit = enabled && frame.activeVisits.find((item) => item.stepId === from);
        return (
          <g key={from + to} fill="none">
            <path d={d} strokeWidth="2" markerEnd="url(#arrow)" className={enabled && a.status !== "pending" ? "edge-on" : "edge-off"} />
            {visit && <path d={d} className="flow-packet" pathLength="1" strokeDasharray="0.14 1" strokeDashoffset={-0.86 * visit.localProgress} />}
          </g>
        );
      })}
    </svg>
  );
}

function EvidenceCard({ frame, dispatch, evidence, stepId }: Props & { evidence: EvidenceView; stepId: OnlineStepId }) {
  const [target, setTarget] = useState(evidence.highlight);
  const price = `每晚 ${frame.price} 元`;
  const [before, after] = frame.question.split(price);
  const clause = evidence.facts.find((fact) => fact.id === "B.clause");
  return (
    <aside className="evidence-banner" aria-label="证据" tabIndex={-1}>
      <div className="flex justify-between gap-2">
        <strong>证据 · {evidence.title} ← {stepId} {NODE_SPECS[stepId].title}</strong>
        <button type="button" className="linkish" onClick={() => dispatch({ type: "closeEvidence" })}>关闭证据</button>
      </div>
      {target === "A" && <p>{factValue(frame, "A.applicationId")} · {factValue(frame, "A.status")} ｜ {evidence.facts[0]?.source}，仅指申请审批状态。</p>}
      {target === "U" && <p>I1 · 员工原句：{before}<mark>{price}</mark>{after}</p>}
      {target === "B" && clause && <p>R6 · {clause.source}：<mark>{clause.value}</mark></p>}
      {target === "C" && <p>同一人、同一晚 · 规则计算：<mark>{factValue(frame, "C.formula")} 元/晚</mark></p>}
      {evidence.highlight === "C" && <div className="pair">
        <button type="button" className="linkish" onClick={() => setTarget("U")}>回到原问题 · {frame.price} 元</button>
        <button type="button" className="linkish" onClick={() => setTarget("B")}>查看制度 · {factValue(frame, "B.limit")} 元</button>
        {target !== "C" && <button type="button" className="linkish" onClick={() => setTarget("C")}>返回算式</button>}
      </div>}
    </aside>
  );
}
function NeighborBar({
  frame,
  stepId,
  onEnter,
}: {
  frame: Frame;
  stepId: OnlineStepId;
  onEnter: (stepId: OnlineStepId, visitKey?: string) => void;
}) {
  const prev = businessPrev(frame, stepId);
  const next = businessNext(frame, stepId);
  return (
    <nav className="links" aria-label="上下游">
      <div className="pair">
        {prev.length === 0 ? <span>起点</span> : null}
        {prev.map((id) => (
          <button key={id} type="button" onClick={() => onEnter(id, neighborKey(frame, id, -1))}>
            ← {id} {NODE_SPECS[id].title}
          </button>
        ))}
      </div>
      <div className="pair">
        {next.map((id) => (
          <button key={id} type="button" onClick={() => onEnter(id, neighborKey(frame, id, 1))}>
            {id} {NODE_SPECS[id].title} →
          </button>
        ))}
        {stepId === "P4" && next.length > 1 ? <span className="hint">分叉可选工具或检索</span> : null}
        {stepId === "M1" && prev.length > 1 ? <span className="hint">汇合可分别回看两路输入</span> : null}
      </div>
    </nav>
  );
}

