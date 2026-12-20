import type { Frame, PlayerCommand } from "../types/contract";
import { statusGlyph } from "./chainView";
import { detailExtras } from "./detailExtras";
import { statusLabel } from "./format";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
}

export function DetailPanel({ frame, dispatch }: Props) {
  const detail = frame.detail;
  if (!frame.expanded) {
    return null;
  }
  const extras = detailExtras(frame);
  return (
    <aside className="detail-drawer panel" aria-label="节点详情">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="serif text-lg">节点详情</h2>
        <button type="button" className="ghost" onClick={() => dispatch({ type: "setExpanded", expanded: false })}>
          关闭
        </button>
      </div>
      <h3 className="mb-2 font-semibold">{detail.title}</h3>
      <p className="mb-2 text-sm">
        {statusGlyph(detail.status)} {statusLabel(detail.status)}
      </p>
      <p className="mb-3 text-sm leading-6">{detail.explanation}</p>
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
          <dt className="text-xs text-[#6b5a40]">下一步及原因</dt>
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
      <div className="mt-3">
        <div className="text-xs text-[#6b5a40]">模拟数据</div>
        <ul className="list-disc pl-5 text-sm">
          {extras.simulatedData.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="mt-3">
        <div className="text-xs text-[#6b5a40]">前后对照</div>
        <ul className="list-disc pl-5 text-sm">
          {extras.beforeAfter.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="mt-3">
        <div className="text-xs text-[#6b5a40]">分支和重试原因</div>
        <ul className="list-disc pl-5 text-sm">
          {extras.branchRetry.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
