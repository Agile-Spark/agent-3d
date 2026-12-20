import type { Frame } from "../types/contract";
import { statusLabel } from "./format";

interface Props {
  frame: Frame;
}

export function DetailPanel({ frame }: Props) {
  const detail = frame.detail;
  return (
    <section className="panel flex h-full min-h-[220px] flex-col p-3" aria-label="当前步骤">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="serif text-lg">当前步骤</h2>
        <span className="text-xs">{statusLabel(detail.status)}</span>
      </div>
      <h3 className="mb-2 font-semibold">{detail.title}</h3>
      <p className="mb-3 text-sm leading-6">{detail.explanation}</p>
      <div className="mb-3" aria-label="本步进度">
        <div className="mb-1 flex items-center justify-between text-xs text-[#6b5a40]">
          <span>localProgress</span>
          <span>{Math.round(detail.localProgress * 100)}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded bg-[#efe4cc]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(detail.localProgress * 100)}>
          <div
            className="h-full bg-[#1f4f6b]"
            style={{ width: `${Math.min(100, Math.max(0, detail.localProgress * 100))}%` }}
          />
        </div>
      </div>
      <dl className="space-y-2 text-sm">
        <div>
          <dt className="text-xs text-[#6b5a40]">输入</dt>
          <dd>{detail.input}</dd>
        </div>
        <div>
          <dt className="text-xs text-[#6b5a40]">动作</dt>
          <dd>{detail.action}</dd>
        </div>
        <div>
          <dt className="text-xs text-[#6b5a40]">输出</dt>
          <dd>{detail.output}</dd>
        </div>
        <div>
          <dt className="text-xs text-[#6b5a40]">去向</dt>
          <dd>{detail.destination}</dd>
        </div>
      </dl>
      <div className="mt-3">
        <div className="text-xs text-[#6b5a40]">状态变化</div>
        <ul className="list-disc pl-5 text-sm">
          {detail.stateChanges.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      {detail.blockedReason ? <p className="mt-3 text-sm">{detail.blockedReason}</p> : null}
      {frame.facts.length > 0 ? (
        <div className="mt-4 border-t border-[#c4b496] pt-3 text-sm">
          <div className="mb-1 text-xs text-[#6b5a40]">当前可见事实</div>
          {frame.facts.map((fact) => (
            <div key={fact.id}>
              {fact.id} = {fact.value}
              {fact.unit ?? ""} · {fact.source}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
