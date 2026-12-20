import {
  ATTENTION_MASK,
  GENERATION_TOKENS,
  GENERATION_VECTORS,
  OFFLINE_NOTES,
  QUERY_POINT,
  RETRIEVAL_CANDIDATES,
} from "../content/scenes";
import { NODE_SPECS, QUERY_TOKENS, QUERY_VECTOR } from "../content/chain";
import { STEPS } from "../content/steps";
import type { Frame, PlayerCommand, StepId } from "../types/contract";
import { isOfflineStep, isOnlineStep } from "../content/chain";
import {
  decodeView,
  hasFact,
  relatedLinks,
  statusGlyph,
  factValue,
  toolTerminal,
  visibleInput,
  visibleOutput,
} from "./chainView";
import { statusLabel } from "./format";

interface Props {
  frame: Frame;
  dispatch: (command: PlayerCommand) => void;
  stepId: StepId;
}

export function NodeInterior({ frame, dispatch, stepId }: Props) {
  const spec = NODE_SPECS[stepId];
  const input = visibleInput(frame, stepId);
  const output = visibleOutput(frame, stepId);
  const progress = frame.inspection?.mode === "offline" ? 1
    : frame.inspection ? (frame.scene.localStepIndex + 1) / frame.scene.localStepCount
    : frame.scene.localProgress;
  const attempts = frame.visits.filter((visit) => visit.stepId === stepId && visit.startMs <= frame.playheadMs);
  const node = frame.graphNodes.find((item) => item.stepId === stepId);
  const opCount = spec.ops.length;
  const litUntil = Math.min(opCount, Math.floor(progress * opCount) + 1);

  return (
    <article className="node-interior" aria-label={`${stepId} ${spec.title}`}>
      <div className="node-head">
        <h2>
          <i>{stepId}</i>
          {spec.title}
          <span>
            {node ? `${statusGlyph(node.status)} ${statusLabel(node.status)}` : "离线准备"}
            {node && node.attempt > 1 ? ` · 第 ${node.attempt} 次` : ""}
          </span>
        </h2>
        <div className="pair">
          {attempts.length > 1 && attempts.map((visit) => (
            <button key={visit.key} type="button" className="linkish"
              onClick={() => dispatch({ type: "selectNode", stepId: visit.stepId, visitKey: visit.key })}>
              第 {visit.attempt} 次
            </button>
          ))}
          {stepId === "V3" && frame.claims.map((claim) => (
            <button key={claim.id} type="button" className="linkish"
              onClick={() => dispatch({ type: "selectClaim", claimId: claim.id })}>
              {claim.label} 来源 ↗
            </button>
          ))}
          {stepId !== "V3" && stepId !== "M3" && relatedLinks(frame, stepId).map((link) => (
            <button
              key={`${link.stepId}-${link.label}`}
              type="button"
              className="linkish"
              onClick={() => {
                if (isOfflineStep(link.stepId)) {
                  dispatch({ type: "openOffline", stepId: link.stepId });
                  return;
                }
                if (isOnlineStep(link.stepId)) {
                  dispatch({ type: "selectNode", stepId: link.stepId });
                }
              }}
            >
              {link.label} ↗
            </button>
          ))}
          {STEPS[stepId].principleSteps ? (
            <button
              type="button"
              className="linkish"
              onClick={() => dispatch({ type: "openPrinciple" })}
            >
              查看原理
            </button>
          ) : null}
          {stepId.startsWith("R") && !spec.related.some((link) => link.stepId === "K1") ? (
            <button type="button" className="linkish" onClick={() => dispatch({ type: "openOffline" })}>
              知识从哪里来？
            </button>
          ) : null}
        </div>
      </div>

      {frame.inspection ? (
        <div className="principle-bar" tabIndex={-1}>
          <span className="badge-principle">原理示意</span>
          <button
            type="button"
            disabled={frame.scene.localStepIndex <= 0}
            onClick={() => dispatch({ type: "localStep", direction: -1 })}
          >
            上一步
          </button>
          <span>
            {frame.scene.localStepIndex + 1}/{Math.max(frame.scene.localStepCount, 1)}{" "}
            {frame.scene.localSteps[frame.scene.localStepIndex]}
          </span>
          <button
            type="button"
            disabled={frame.scene.localStepIndex >= frame.scene.localStepCount - 1}
            onClick={() => dispatch({ type: "localStep", direction: 1 })}
          >
            下一步
          </button>
          <button type="button" onClick={() => dispatch({ type: "closeInspection" })}>
            {frame.inspection.mode === "offline" ? "返回检索" : "返回原位置"}
          </button>
        </div>
      ) : null}

      <div className="flow" style={{ "--p": progress } as React.CSSProperties}>
        <div className="port">
          <label>输入</label>
          <b>{input.title}</b>
          <p>{input.body}</p>
        </div>
        <div className="logic">
          <label>内部结构 · 原理示意</label>
          <div className="transfer" aria-hidden="true" />
          <div className="ops">
            {spec.ops.map((op, index) => (
              <div key={op.label} className={index < litUntil ? "op-on" : "op-off"}>
                {op.fork ? (
                  <div className="fork">
                    {op.fork.map((item) => (
                      <b key={item}>{item}</b>
                    ))}
                  </div>
                ) : (
                  <b>{op.label}</b>
                )}
              </div>
            ))}
          </div>
          <LensBody frame={frame} stepId={stepId} progress={progress} />
        </div>
        <div className="port out">
          <label>输出</label>
          <b>{output.title}</b>
          <p>{output.body}</p>
          <small className="hint">→ {STEPS[stepId].destination}</small>
        </div>
      </div>
      <details>
        <summary>处理逻辑与判断依据</summary>
        <p>{spec.judge}</p>
        <p>{STEPS[stepId].explanation}</p>
      </details>
    </article>
  );
}

function LensBody({ frame, stepId, progress }: { frame: Frame; stepId: StepId; progress: number }) {
  if (stepId === "P4") {
    return <p>单号 → 工具轨{frame.graphNodes.some((node) => node.lane === "retrieval" && node.reachable)
      ? " ｜ 城市、类别、人群 → 检索轨" : " ｜ 无制度查询需求"}</p>;
  }
  if (stepId === "R3" || stepId === "G2") {
    return <CompareVectors frame={frame} stepId={stepId} />;
  }
  if (stepId === "R4" || stepId === "R5" || stepId === "R6") {
    return <RetrievalBoard frame={frame} stepId={stepId} progress={progress} />;
  }
  if (stepId === "M1") {
    return <JoinWait frame={frame} />;
  }
  if (stepId === "M3") {
    return <FormulaBoard frame={frame} />;
  }
  if (typeof stepId === "string" && stepId.startsWith("G")) {
    return <GenerationBoard frame={frame} stepId={stepId} progress={progress} />;
  }
  if (stepId === "V1" || stepId === "V2" || stepId === "V3") {
    return <VerifyBoard frame={frame} />;
  }
  if (stepId === "T3") {
    return <RetryBoard frame={frame} />;
  }
  if (stepId.startsWith("K")) {
    return <p className="hint">提问前已完成：{OFFLINE_NOTES[frame.scene.localStepIndex]}。</p>;
  }
  return null;
}

function CompareVectors({ frame, stepId }: { frame: Frame; stepId: StepId }) {
  const showR3 = stepId === "R3" || frame.inspection?.mode === "principle";
  return (
    <div className="compare-grid">
      <div>
        <strong>R3 查询侧</strong>
        <div className="token-row">
          {QUERY_TOKENS.map((token) => (
            <span key={token}>{token}</span>
          ))}
        </div>
        <p className="hint">多个位置聚合成一条查询向量 q = [{QUERY_VECTOR.join(", ")}]</p>
        {showR3 ? <div className="vector-col">{QUERY_VECTOR.map((n) => n.toFixed(2)).join(" ")}</div> : null}
      </div>
      <div>
        <strong>G2 生成侧</strong>
        <GenerationTokens frame={frame} />
        <p className="hint">每个 Token 保留一条向量，不池化。</p>
      </div>
    </div>
  );
}

function GenerationTokens({ frame }: { frame: Frame }) {
  const tokens = hasFact(frame, "B.limit")
    ? GENERATION_TOKENS
    : hasFact(frame, "A.status")
      ? [
          { text: "已", id: 11 },
          { text: "通过", id: 12 },
        ]
      : [{ text: "待", id: 1 }];
  return (
    <div className="token-row">
      {tokens.map((token, index) => (
        <span key={token.text}>
          {token.text}/{token.id}
          <i className="vector-col">{(GENERATION_VECTORS[index] ?? GENERATION_VECTORS[0]).join(" ")}</i>
        </span>
      ))}
    </div>
  );
}

function RetrievalBoard({ frame, stepId, progress }: { frame: Frame; stepId: StepId; progress: number }) {
  const items = RETRIEVAL_CANDIDATES.filter((item) => frame.retrievalIds.includes(item.id));
  const semantic = [...items].sort((a, b) => a.semanticRank - b.semanticRank);
  const keyword = items.filter((item) => item.keywordHit);
  const clause = factValue(frame, "B.clause");
  const ordered = [...items].sort((a, b) => a.rerank - b.rerank);
  return (
    <div className="retrieval-board">
      {stepId === "R4" ? (
        <div className="retrieval-top">
          <div>
            <svg viewBox="30 18 60 50" className="plot" aria-label="检索投影点图">
              {semantic.map((item, i) => (
                <g key={item.id}>
                  <line x1={QUERY_POINT.x} y1={QUERY_POINT.y} x2={item.point.x} y2={item.point.y}
                    pathLength="1" strokeDasharray="1" strokeDashoffset={1 - Math.min(1, progress * 2)} />
                  <circle cx={item.point.x} cy={item.point.y} r="1.8" className="cand-on" />
                  <text x={item.point.x + 3} y={item.point.y} fontSize="5">{i + 1}</text>
                </g>
              ))}
              <circle className="query-dot" cx={QUERY_POINT.x} cy={QUERY_POINT.y} r="2.2" />
              <text x="45" y="47" fontSize="5">查询</text>
            </svg>
            <p className="hint">投影距离不决定排名</p>
          </div>
          <ol>
            <li>语义召回</li>
            {semantic.map((item, i) => <li key={item.id}>{i + 1}. {item.title}</li>)}
          </ol>
          <ol className={progress > 0.5 ? "hit" : ""}>
            <li>关键词命中</li>
            {keyword.map((item) => <li key={item.id}><mark>上海</mark>{item.title.slice(2)}</li>)}
          </ol>
        </div>
      ) : stepId === "R5" ? (
        <div className="dedupe">
          <strong>{items.length + keyword.length} 次命中 → {items.length} 个片段</strong>
          {semantic.map((item) => <p key={item.id}>{item.title} · 语义{item.keywordHit && <span> ＋ 关键词</span>}</p>)}
        </div>
      ) : (
        <ol className="rerank">
          {ordered.map((item, i) => (
            <li key={item.id} className={progress * items.length >= i + 1 ? "checked" : ""}>
              {i + 1}. {item.title} · {item.dropReason ?? "符合城市、类别与人群"}
            </li>
          ))}
          {clause && <li><blockquote>{clause}</blockquote></li>}
        </ol>
      )}
    </div>
  );
}

function JoinWait({ frame }: { frame: Frame }) {
  const tool = toolTerminal(frame);
  const rag = frame.graphNodes.find((node) => node.stepId === "R6");
  const aReady = hasFact(frame, "A.status");
  const bReady = hasFact(frame, "B.limit");
  return (
    <div className="join-wait">
      <div>
        工具轨：{tool ? `${statusGlyph(tool.status)} ${statusLabel(tool.status)}` : "未选"}
        {aReady ? " · A 已到汇合口" : tool && tool.status === "failed" ? " · 失败终态" : " · 尚未返回"}
      </div>
      <div>
        检索轨：{rag?.reachable ? `${statusGlyph(rag.status)} ${statusLabel(rag.status)}` : "未选"}
        {bReady ? " · B 已到汇合口" : rag?.status === "failed" || (rag?.status === "done" && !bReady) ? " · 无适用条款" : rag?.reachable ? " · 仍在检索" : ""}
      </div>
    </div>
  );
}

function FormulaBoard({ frame }: { frame: Frame }) {
  const limit = frame.facts.find((fact) => fact.id === "B.limit");
  const delta = frame.facts.find((fact) => fact.id === "C.delta");
  const clause = factValue(frame, "B.clause");
  return (
    <div className="formula">
      <div className="fly-in">U 报价 {frame.price ?? "—"}</div>
      <div className={limit ? "fly-in" : ""}>B 上限 {limit ? limit.value : "尚未取得"}</div>
      <p className="serif text-xl">
        {frame.price ?? "?"} − {limit ? limit.value : "?"} = {delta ? delta.value : "?"} 元/晚
      </p>
      <p>同一人、同一晚，由规则计算。</p>
      <details><summary>U · 原始报价</summary>{frame.question}</details>
      {clause && <details><summary>B · 制度原句</summary>{clause} · {limit?.source}</details>}
    </div>
  );
}

function GenerationBoard({ frame, stepId, progress }: { frame: Frame; stepId: StepId; progress: number }) {
  const decode = decodeView(frame);
  const maskStep = frame.inspection ? frame.scene.localStepIndex : Math.min(3, Math.floor(progress * 4));
  return (
    <div className="gen-board">
      {stepId === "G1" || stepId === "G2" ? <GenerationTokens frame={frame} /> : null}
      {stepId === "G4" ? (
        <table>
          <caption>第 2 行 · {frame.scene.localSteps[maskStep]}，未来列不参与</caption>
          <tbody>
            {ATTENTION_MASK.map((row, i) => (
              <tr key={i} className={i === 1 ? "focus-row" : ""}>
                {row.map((cell, j) => (
                  <td key={j} className={j > i ? "masked" : ""}>
                    {j > i ? (maskStep > 0 ? "遮住" : "未来") : maskStep < 2 ? `Q${i + 1}·K${j + 1}` : cell.toFixed(2)}
                    {i === 1 && j <= i && maskStep === 3 && ` × V${j + 1}`}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {stepId === "G6" || stepId === "G7" ? (
        <div>
          <div>序列区：{decode.prefix || "（已有前缀）"} {decode.appended.map((token) => `[${token}]`).join(" ")}</div>
          {decode.candidates.length > 0 && <div className="token-row candidates">
            {decode.candidates.map((item) => (
              <span key={item.text} style={{ "--prob": `${item.p * 100}%` } as React.CSSProperties}>
                {item.text} {Math.round(item.p * 100)}%
              </span>
            ))}
          </div>}
          <p className="hint">候选可以显示尚未选中的词；序列区只显示已写入的词。已追加 {decode.appended.length} 枚。</p>
        </div>
      ) : null}
    </div>
  );
}

function VerifyBoard({ frame }: { frame: Frame }) {
  return (
    <div className="verify-board">
      {frame.draft ? (
        <div>
          <div>草稿状态：{frame.draft.status === "pending" ? "待核验" : frame.draft.status === "blocked" ? "已拦截" : "通过"}</div>
          {frame.draft.fields.map((field, index) => (
            <div key={field.name} className={frame.draft?.status !== "pending" || frame.scene.localProgress * frame.draft.fields.length >= index ? "checked" : ""}>
              {field.name}：{field.value} · 来源 {field.source}
            </div>
          ))}
        </div>
      ) : (
        <p>草稿尚未生成，或本情景使用安全模板。</p>
      )}
      {frame.teachingCompare ? (
        <div className="blocked-compare">
          <strong>{frame.teachingCompare.label}对照</strong>
          <div>错误草稿：超出 {frame.teachingCompare.wrongValue} 元</div>
          <div>已核对事实：超出 {frame.teachingCompare.correctValue} 元</div>
        </div>
      ) : null}
    </div>
  );
}

function RetryBoard({ frame }: { frame: Frame }) {
  const visits = frame.visits.filter((visit) => visit.stepId === "T3" && visit.startMs <= frame.playheadMs);
  return (
    <div className="retry-board">
      {visits.map((visit) => (
        <div key={visit.key}>
          第 {visit.attempt} 次 · {visit.reason || "等待只读查询响应"}
        </div>
      ))}
      {visits.length === 0 ? <p>响应未到，不填结果。</p> : null}
    </div>
  );
}
