import { STEPS } from "../content/steps";
import type { Frame, PlayerCommand } from "../types/contract";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
}

function statusWord(status: Frame["status"]): string {
  switch (status) {
    case "ready":
      return "待发送";
    case "playing":
      return "播放中";
    case "paused":
      return "已暂停";
    case "waiting":
      return "等待补充";
    case "ended":
      return "已结束";
    default:
      return status;
  }
}

function nowText(frame: Frame): string {
  if (frame.status === "ready") {
    return "发送后可点选节点查看详情";
  }
  if (frame.status === "waiting") {
    return "P3 缺少出差申请编号，补充后继续";
  }
  if (frame.status === "ended") {
    return "已交付回复 · 可点选节点回看";
  }
  const live = frame.activeVisits
    .map((visit) => `${visit.stepId} ${STEPS[visit.stepId].title}${visit.attempt > 1 ? " · 第 2 次" : ""}`)
    .join(" / ");
  return live || "正在处理";
}

export function Controls({ frame, dispatch }: Props) {
  return (
    <footer className="play-bar" aria-label="播放控制">
      <div className="transport" aria-live="polite">
        <div className={`play-status status-${frame.status}`}>{statusWord(frame.status)}</div>
        <span className="play-now">{nowText(frame)}</span>
      </div>
      <div className="controls-bar">
        {frame.controls.canSupplement ? (
          <button type="button" className="supplement-btn" onClick={() => dispatch({ type: "supplement" })}>
            补充 TR-042
          </button>
        ) : null}
        <button
          type="button"
          className="primary"
          disabled={!frame.controls.canSend}
          onClick={() => dispatch({ type: "send" })}
        >
          发送并演示
        </button>
        <button
          type="button"
          disabled={!frame.controls.canStep && !(frame.status === "waiting" && !frame.inspection)}
          onClick={() => dispatch({ type: "step", direction: -1 })}
        >
          上一步
        </button>
        {frame.status === "playing" ? (
          <button type="button" className="primary" onClick={() => dispatch({ type: "pause" })}>
            暂停
          </button>
        ) : (
          <button
            type="button"
            className={frame.status === "paused" ? "primary" : ""}
            disabled={!frame.controls.canResume}
            onClick={() => dispatch({ type: "resume" })}
          >
            继续
          </button>
        )}
        <button
          type="button"
          disabled={!frame.controls.canStep}
          onClick={() => dispatch({ type: "step", direction: 1 })}
        >
          下一步
        </button>
        <button
          type="button"
          disabled={!frame.controls.canReplay}
          onClick={() => dispatch({ type: "replay" })}
        >
          重播
        </button>
      </div>
    </footer>
  );
}
