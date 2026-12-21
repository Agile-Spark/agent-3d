import type { Frame } from "../types/contract";
import { supplemented } from "./present";

interface Props {
  frame: Frame;
}

export function SummaryBar({ frame }: Props) {
  const replies = frame.messages.filter((message) => message.role === "assistant");
  const delivered = replies.filter((message) => message.segments.map((segment) => segment.text).join("") !== "请提供出差申请编号");
  const waiting = frame.status === "waiting";
  const historyAsk = supplemented(frame);
  return (
    <section className="summary-bar" aria-label="问题与回复摘要">
      <div>
        <span>问题</span>
        <strong>{frame.question}</strong>
      </div>
      <div>
        <span>回复</span>
        <div className="summary-copy">
          {frame.status === "ready" ? (
            <em>发送后显示回复。</em>
          ) : waiting ? (
            <em className="is-waiting">请提供出差申请编号</em>
          ) : delivered.length > 0 ? (
            delivered.map((message) => (
              <p key={message.id}>
                {message.segments.map((segment) => segment.text).join("")}
              </p>
            ))
          ) : historyAsk ? (
            <em>追问：请提供出差申请编号 · 已补充 TR-042</em>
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
      </div>
    </section>
  );
}
