import { useEffect, useRef } from "react";
import { CHAIN_GROUPS, NODE_SPECS, OFFLINE_GROUP, isOnlineStep } from "../content/chain";
import type { Frame, PlayerCommand, StepId } from "../types/contract";
import { nodeOf, statusGlyph } from "./chainView";
import { detailExtras } from "./detailExtras";
import { statusLabel } from "./format";
import { displayCopy, interceptLabel, nodeDisplayStatus } from "./present";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
  inspectId: StepId | null;
}

function groupMeta(stepId: StepId): { code: string; title: string } {
  if (stepId.startsWith("K")) {
    return { code: OFFLINE_GROUP.code, title: OFFLINE_GROUP.title };
  }
  const group = isOnlineStep(stepId)
    ? CHAIN_GROUPS.find((item) => item.steps.includes(stepId))
    : undefined;
  return group ? { code: group.code, title: group.title } : { code: "", title: "" };
}

export function DetailPanel({ frame, dispatch, inspectId }: Props) {
  const detail = frame.detail;
  const stepId = detail.stepId ?? inspectId;
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
  }, [stepId, frame.expanded]);

  if (!frame.expanded || !stepId) {
    return null;
  }
  const extras = detailExtras(frame);
  const spec = NODE_SPECS[stepId];
  const group = groupMeta(stepId);
  const graphNode = isOnlineStep(stepId) ? nodeOf(frame, stepId) : undefined;
  const offline = stepId.startsWith("K");
  const blocked = Boolean(detail.blockedReason) || (!offline && !detail.stepId);
  const attempt = graphNode?.attempt ?? 1;
  const rawStatus = blocked ? (graphNode?.status ?? "blocked") : detail.status;
  const status = nodeDisplayStatus(frame, rawStatus === "skipped" && blocked ? "skipped" : rawStatus, stepId);
  const blockedStatus = blocked ? nodeDisplayStatus(frame, graphNode?.status ?? "blocked", stepId) : status;
  const shownStatus = blocked ? blockedStatus : status;
  const presentedSkip = shownStatus === "skipped";
  const intercept = interceptLabel(frame, stepId, shownStatus);
  const statusWord = offline
    ? "离线"
    : intercept ?? (shownStatus === "waiting" ? "待补充" : shownStatus === "blocked" ? "阻断" : statusLabel(shownStatus));
  const hasSite = !blocked && (offline || detail.outputReady || detail.status === "active" || detail.status === "waiting" || detail.status === "failed" || detail.status === "done");
  const showCompare =
    Boolean(frame.teachingCompare) &&
    hasSite &&
    ["G8", "V1", "V2"].includes(stepId);

  return (
    <aside className="side-rail is-detail" aria-label="工作流与节点详情">
      <div className="aside-head">
        <h2>节点详情</h2>
        <button
          ref={backRef}
          type="button"
          className="back-rail"
          aria-label="关闭节点详情，返回工作流，Esc"
          onClick={() => dispatch({ type: "setExpanded", expanded: false })}
        >
          返回工作流
        </button>
      </div>
      <div className="detail-identity">
        <div className="muted">
          {offline ? "提问前已完成 · " : `${group.code} / `}
          {group.title}
        </div>
        <div className="detail-title-line">
          <b>
            <code>{stepId}</code> {spec.title}
          </b>
          <span>
            {offline ? "▣" : statusGlyph(intercept ? "failed" : shownStatus)} {statusWord}
            {!offline && hasSite ? ` · 第 ${attempt} 次` : ""}
          </span>
        </div>
      </div>
      <div className="detail-body" tabIndex={0} role="region" aria-label={`${spec.title}详情，可上下滚动`}>
        {showCompare && frame.teachingCompare ? (
          <p className="detail-compare">
            已拦截 草稿 {frame.teachingCompare.wrongValue} 元 → 核对后 {frame.teachingCompare.correctValue} 元
          </p>
        ) : null}

        {blocked ? (
          <>
            <p className="detail-warning">
              {presentedSkip
                ? (graphNode?.explanation ?? "本次未选择该分支或未满足执行条件，无可查看的输出。")
                : (detail.blockedReason ?? graphNode?.explanation ?? "当前不能查看本轮现场。")}
            </p>
            <dl>
              <dt>输出</dt>
              <dd>—</dd>
            </dl>
            <p className="muted">没有执行现场，播放位置保持不变。</p>
          </>
        ) : (
          <>
            <h3>节点职责</h3>
            <p>{displayCopy(detail.explanation)}</p>
            <ol>
              {spec.ops.map((op) => (
                <li key={op.label}>
                  {op.label}
                  {op.fork ? <div className="fork">{op.fork.join(" · ")}</div> : null}
                </li>
              ))}
            </ol>
            <div className="rule">
              <b>判断规则</b>
              {spec.judge}
            </div>
            <h3>{offline ? "离线准备" : "本轮现场"}</h3>
            <dl>
              <dt>输入</dt>
              <dd>{detail.input}</dd>
              <dt>动作</dt>
              <dd>{displayCopy(detail.action)}</dd>
              <dt>输出</dt>
              <dd>{detail.output}</dd>
              <dt>流向</dt>
              <dd>{displayCopy(detail.destination)}</dd>
            </dl>
            <h3>状态变更</h3>
            <ul>
              {extras.beforeAfter.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3>分支与重试原因</h3>
            <ul>
              {extras.branchRetry.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3>模拟数据</h3>
            <ul>
              {extras.simulatedData.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="muted">{offline ? "离线旁路不改变在线播放位置。" : "仅展示当前停点已经可见的信息。"}</p>
          </>
        )}
      </div>
    </aside>
  );
}
