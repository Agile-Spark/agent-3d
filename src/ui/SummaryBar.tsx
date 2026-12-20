import type { Frame } from "../types/contract";

interface Props {
  frame: Frame;
}

export function SummaryBar({ frame }: Props) {
  const replies = frame.messages.filter((message) => message.role === "assistant");
  return (
    <section className="overlay-card summary-bar" aria-label="问题与回复摘要">
      <div>
        <span>问题</span>
        <strong>{frame.question}</strong>
      </div>
      <div>
        <span>回复</span>
        {frame.status === "ready" ? (
          <em>发送后才会出现答案。</em>
        ) : replies.length === 0 ? (
          <em>尚未交付回复。</em>
        ) : (
          replies.map((message) => (
            <p key={message.id}>
              {message.segments.map((segment) => segment.text).join("")}
            </p>
          ))
        )}
      </div>
    </section>
  );
}
