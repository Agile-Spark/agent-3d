import {
  ATTENTION_MASK,
  GENERATION_TOKENS,
  GENERATION_VECTORS,
  NEXT_TOKEN_ROUNDS,
  QUERY_POINT,
  RETRIEVAL_CANDIDATES,
} from "../content/scenes";
import type { Frame, PlayerCommand } from "../types/contract";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
}

export function SceneLens({ frame, dispatch }: Props) {
  const stepId = frame.detail.stepId;
  return (
    <div className="border border-[#c4b496] bg-[#fff8ea] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <strong>{frame.scene.title}</strong>
        <div className="flex gap-2">
          {frame.detail.stepId &&
          ["R1", "R3", "R4", "R6", "G1", "G2", "G3", "G4", "G5", "G6", "G7"].includes(
            frame.detail.stepId,
          ) ? (
            <button
              type="button"
              className="border border-[#1f4f6b] px-2 py-1 text-xs"
              onClick={() => dispatch({ type: "openPrinciple" })}
            >
              查看原理
            </button>
          ) : null}
          {frame.inspection ? (
            <button
              type="button"
              className="border border-[#c4b496] px-2 py-1 text-xs"
              onClick={() => dispatch({ type: "closeInspection" })}
            >
              返回原位置
            </button>
          ) : null}
        </div>
      </div>
      {frame.inspection ? (
        <div className="mb-3 flex items-center gap-2 text-sm">
          <button type="button" onClick={() => dispatch({ type: "localStep", direction: -1 })}>
            原理上一步
          </button>
          <span>
            {frame.scene.localStepIndex + 1}/{Math.max(frame.scene.localStepCount, 1)}{" "}
            {frame.scene.localSteps[frame.scene.localStepIndex]}
          </span>
          <button type="button" onClick={() => dispatch({ type: "localStep", direction: 1 })}>
            原理下一步
          </button>
        </div>
      ) : null}

      {stepId === "R3" || frame.scene.kind === "retrieval" ? (
        <RetrievalLens frame={frame} />
      ) : null}
      {frame.scene.kind === "generation" || (typeof stepId === "string" && stepId.startsWith("G")) ? (
        <GenerationLens frame={frame} />
      ) : null}
      {frame.scene.kind === "merge" ? <MergeLens frame={frame} /> : null}
      {frame.scene.kind === "verification" ? <VerifyLens frame={frame} /> : null}
      {frame.scene.kind === "offline" ? (
        <p className="text-sm">离线准备不计入在线时长。当前：{frame.detail.title}</p>
      ) : null}
      {frame.scene.kind === "tool" || frame.scene.kind === "receive" || frame.scene.kind === "route" ? (
        <p className="text-sm leading-6">{frame.detail.explanation}</p>
      ) : null}

      <div className="mt-3 h-2 bg-[#e7dcc4]">
        <div
          className="h-2 bg-[#c9842a]"
          style={{ width: `${Math.round(frame.scene.localProgress * 100)}%` }}
        />
      </div>
    </div>
  );
}

function RetrievalLens({ frame }: { frame: Frame }) {
  const hasB = frame.facts.some((fact) => fact.id === "B.limit");
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div>
        <p className="mb-2 text-sm">R3 把一段查询表示成一个向量，用来找文档。</p>
        <svg viewBox="0 0 100 80" className="h-40 w-full border border-[#c4b496] bg-white">
          <circle cx={QUERY_POINT.x} cy={QUERY_POINT.y} r="3" fill="#8a4b12" />
          <text x={QUERY_POINT.x + 4} y={QUERY_POINT.y} fontSize="4">
            查询
          </text>
          {RETRIEVAL_CANDIDATES.map((item) => (
            <g key={item.id}>
              <circle cx={item.point.x} cy={item.point.y} r="2.4" fill="#1f4f6b" />
              <text x={item.point.x + 3} y={item.point.y} fontSize="4">
                {item.title}
              </text>
            </g>
          ))}
        </svg>
        <p className="mt-1 text-xs">投影距离只帮助观看，不作为排序依据。</p>
      </div>
      <ol className="space-y-2 text-sm">
        {RETRIEVAL_CANDIDATES.map((item) => (
          <li key={item.id} className="border border-[#c4b496] p-2">
            <div>
              {item.title} · 重排名次 {item.rerank}
            </div>
            {hasB ? <div>{item.snippet}</div> : <div>候选原文将在选证后揭示</div>}
            {item.dropReason && hasB ? <div>淘汰：{item.dropReason}</div> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

function GenerationLens({ frame }: { frame: Frame }) {
  const showLimit = frame.facts.some((fact) => fact.id === "B.limit");
  const showDelta = frame.facts.some((fact) => fact.id === "C.delta");
  const tokens = showLimit ? GENERATION_TOKENS : [{ text: "已", id: 11 }, { text: "通过", id: 12 }];
  const round = frame.scene.localStepIndex >= 2 ? 1 : 0;
  const current = showDelta
    ? (NEXT_TOKEN_ROUNDS[round] ?? NEXT_TOKEN_ROUNDS[0])
    : {
        prefix: "已通过",
        candidates: [
          { text: "。", p: 0.7 },
          { text: "，", p: 0.1 },
          { text: "其他", p: 0.2 },
        ],
        chosen: "。",
      };
  return (
    <div className="space-y-3 text-sm">
      <p>G2 把每个生成模型输入 Token 映射成一条向量，用于上下文计算。</p>
      <div className="flex flex-wrap gap-2">
        {tokens.map((token) => (
          <span key={token.text} className="border border-[#c4b496] px-2 py-1">
            {token.text} / {token.id}
          </span>
        ))}
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        {GENERATION_VECTORS.map((vector, index) => (
          <div key={index} className="mono border border-[#c4b496] p-2 text-xs">
            位置 {index + 1}: [{vector.join(", ")}]
          </div>
        ))}
      </div>
      <table className="w-full border-collapse text-xs">
        <caption className="mb-1 text-left">因果遮罩：未来位置不可见</caption>
        <tbody>
          {ATTENTION_MASK.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className="border border-[#c4b496] p-1">
                  {j > i ? "遮住" : cell.toFixed(2)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <div>已追加 Token：{frame.playheadMs >= 0 ? current.prefix : ""}</div>
        <div className="mt-1 flex flex-wrap gap-2">
          {current.candidates.map((item) => (
            <span key={item.text} className="border border-[#c4b496] px-2 py-1">
              {item.text} {Math.round(item.p * 100)}%
            </span>
          ))}
        </div>
        <p className="mt-1 text-xs">候选分数不是答案正确率。原理示意数值均为固定素材。</p>
      </div>
    </div>
  );
}

function MergeLens({ frame }: { frame: Frame }) {
  const price = 650;
  const limit = frame.facts.find((fact) => fact.id === "B.limit")?.value;
  const delta = frame.facts.find((fact) => fact.id === "C.delta")?.value;
  return (
    <div className="space-y-2 text-sm">
      <p>已确认事实：{frame.facts.map((fact) => `${fact.id}=${fact.value}`).join("；") || "尚无"}</p>
      {limit && delta ? (
        <p className="serif text-xl">
          {price} − {limit} = {delta} 元/晚
        </p>
      ) : (
        <p>口径未齐或本情景不计算差额。</p>
      )}
    </div>
  );
}

function VerifyLens({ frame }: { frame: Frame }) {
  return (
    <div className="space-y-2 text-sm">
      {frame.draft ? (
        <div className="border border-[#c4b496] p-2">
          <div>草稿状态：{frame.draft.status === "pending" ? "待核验" : frame.draft.status === "blocked" ? "已拦截" : "通过"}</div>
          {frame.draft.fields.map((field) => (
            <div key={field.name}>
              {field.name}：{field.value} · 来源 {field.source}
            </div>
          ))}
        </div>
      ) : (
        <p>草稿尚未生成，或本情景使用安全模板。</p>
      )}
      {frame.teachingCompare ? (
        <div className="border border-[#8f2d2d] bg-[#f8e8e4] p-2">
          <strong>{frame.teachingCompare.label}对照</strong>
          <div>错误草稿：超出 {frame.teachingCompare.wrongValue} 元</div>
          <div>已核对事实：超出 {frame.teachingCompare.correctValue} 元</div>
        </div>
      ) : null}
    </div>
  );
}
