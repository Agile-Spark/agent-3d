import { useEffect, useRef } from "react";
import { CHAIN_GROUPS, NODE_SPECS, OFFLINE_GROUP, isOnlineStep } from "../content/chain";
import type { Frame, PlayerCommand, StepId } from "../types/contract";
import { nodeOf, statusGlyph } from "./chainView";
import { detailExtras } from "./detailExtras";
import { statusLabel } from "./format";
import { interceptLabel, nodeDisplayStatus } from "./present";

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
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
  }, [stepId, frame.expanded]);
  // 换节点时回到第一段，避免沿用上一步的滚动位置。
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [stepId, frame.expanded]);

  if (!frame.expanded || !stepId) {
    return null;
  }
  const extras = detailExtras(frame, stepId);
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
  const hasSite =
    !blocked &&
    (offline ||
      detail.outputReady ||
      detail.status === "active" ||
      detail.status === "waiting" ||
      detail.status === "failed" ||
      detail.status === "done");
  const showCompare =
    Boolean(frame.teachingCompare) && hasSite && ["G8", "V1", "V2"].includes(stepId);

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
      <div
        ref={bodyRef}
        className="detail-body"
        tabIndex={0}
        role="region"
        aria-label={`${spec.title}详情，可上下滚动`}
      >
        {showCompare && frame.teachingCompare ? (
          <p className="detail-compare">
            已拦截 草稿 {frame.teachingCompare.wrongValue} 元 → 核对后 {frame.teachingCompare.correctValue} 元
          </p>
        ) : null}

        {blocked ? (
          <p className="detail-warning">
            {presentedSkip
              ? (graphNode?.explanation ?? "本次未选择该分支或未满足执行条件，无可查看的输出。")
              : (detail.blockedReason ?? graphNode?.explanation ?? "当前不能查看本轮现场。")}
          </p>
        ) : null}

        {extras.sections.map((section, index) => (
          <section
            key={section.key}
            className={`detail-section detail-section-${section.key}`}
            aria-labelledby={`detail-heading-${section.key}`}
          >
            <h3 id={`detail-heading-${section.key}`}>
              <span className="detail-section-index" aria-hidden="true">
                {index + 1}
              </span>
              {section.title}
            </h3>
            {section.paragraphs.map((line, lineIndex) => (
              <p key={`${section.key}-p-${lineIndex}`}>{line}</p>
            ))}
            {section.bullets.length > 0 ? (
              <ul>
                {section.bullets.map((line, lineIndex) => (
                  <li key={`${section.key}-b-${lineIndex}`}>{line}</li>
                ))}
              </ul>
            ) : null}
            {section.ops && section.ops.length > 0 ? (
              <ol>
                {section.ops.map((op) => (
                  <li key={op.label}>
                    {op.label}
                    {op.fork ? <div className="fork">{op.fork.join(" · ")}</div> : null}
                  </li>
                ))}
              </ol>
            ) : null}
            {section.rule ? (
              <div className="rule">
                <b>判断规则</b>
                {section.rule}
              </div>
            ) : null}
          </section>
        ))}

        <p className="muted">{offline ? "离线旁路不改变在线播放位置。" : "仅展示当前停点已经可见的信息。"}</p>
      </div>
    </aside>
  );
}
