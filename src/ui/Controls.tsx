import type { Frame, PlayerCommand } from "../types/contract";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
}

export function Controls({ frame, dispatch }: Props) {
  return (
    <div className="overlay-card controls-bar" aria-label="播放控制">
      <button
        type="button"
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
        <button type="button" onClick={() => dispatch({ type: "pause" })}>
          暂停
        </button>
      ) : (
        <button
          type="button"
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
  );
}
