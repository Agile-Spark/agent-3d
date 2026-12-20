import type { Frame, PlayerCommand } from "../types/contract";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
}

export function ChatPanel({ frame, dispatch }: Props) {
  return (
    <section className="panel flex h-full min-h-[220px] flex-col p-3" aria-label="员工对话">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="serif text-lg">员工对话</h2>
        <span className="text-xs text-[#6b5a40]">仅员工可见内容</span>
      </div>
      <p className="mb-3 text-sm leading-6">{frame.question}</p>
      <div className="mb-3 flex flex-wrap gap-2 text-xs">
        <span className="border border-[#c4b496] px-2 py-1">问题来自员工</span>
        <span className="border border-[#c4b496] px-2 py-1">
          权限来自会话 · {frame.session.company} · {frame.session.role}
        </span>
      </div>
      <div className="flex-1 space-y-3 overflow-auto">
        {frame.status === "ready" ? (
          <p className="text-sm text-[#6b5a40]">选择情景后点击“发送并演示”。首屏不显示答案。</p>
        ) : (
          frame.messages.map((message) => (
            <article
              key={message.id}
              className={
                message.role === "employee"
                  ? "ml-6 border border-[#c4b496] bg-[#fff8ea] p-3"
                  : "mr-6 border border-[#1f4f6b] bg-[#eef4f7] p-3"
              }
            >
              <div className="mb-1 text-xs text-[#6b5a40]">
                {message.role === "employee" ? "员工" : "助手"}
              </div>
              <p className="text-sm leading-6">
                {message.segments.map((segment, index) =>
                  segment.kind === "claim" ? (
                    <button
                      key={`${message.id}-${segment.claimId}-${index}`}
                      type="button"
                      className="mx-0.5 border-b-2 border-[#8a4b12] font-semibold text-[#8a4b12]"
                      onClick={() =>
                        dispatch({ type: "selectClaim", claimId: segment.claimId })
                      }
                    >
                      {segment.text}
                    </button>
                  ) : (
                    <span key={`${message.id}-t-${index}`}>{segment.text}</span>
                  ),
                )}
              </p>
            </article>
          ))
        )}
        {frame.controls.canSupplement ? (
          <button
            type="button"
            className="supplement-chat w-full bg-[#1f4f6b] px-3 py-2 text-sm text-white"
            onClick={() => dispatch({ type: "supplement" })}
          >
            补充 TR-042
          </button>
        ) : null}
      </div>
    </section>
  );
}
