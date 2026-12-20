import { useCallback, useEffect, useMemo, useReducer } from "react";
import { assembleFrame } from "./player/frame";
import { createInitialState, reducePlayer } from "./player/reducer";
import type { PlayerCommand, ScenarioId } from "./types/contract";
import { Controls } from "./ui/Controls";
import { DetailPanel } from "./ui/DetailPanel";
import { GraphPanel } from "./ui/GraphPanel";
import { SummaryBar } from "./ui/SummaryBar";

export default function App() {
  const [state, rawDispatch] = useReducer(reducePlayer, undefined, () =>
    createInitialState("S0"),
  );
  const frame = useMemo(() => assembleFrame(state), [state]);

  const dispatch = useCallback((command: PlayerCommand) => {
    rawDispatch(command);
  }, []);

  useEffect(() => {
    if (state.status !== "playing") {
      return;
    }
    let frameId = 0;
    const loop = (nowMs: number) => {
      rawDispatch({ type: "tick", nowMs, runId: state.runId });
      frameId = window.requestAnimationFrame(loop);
    };
    frameId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(frameId);
  }, [state.status, state.runId]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) {
        rawDispatch({ type: "hidePage" });
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }
      if (frame.expanded) {
        dispatch({ type: "setExpanded", expanded: false });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch, frame.expanded]);

  return (
    <div className={`app-shell ${frame.status !== "ready" ? "is-running" : ""}`}>
      <header className="site-header">
        <div>
          <p className="eyebrow">企业问答 AGENT</p>
          <h1>一句提问，答案从哪里来？</h1>
        </div>
        <label className="scenario-select">
          情景
          <select
            value={frame.scenarioId}
            onChange={(event) =>
              dispatch({
                type: "selectScenario",
                scenarioId: event.target.value as ScenarioId,
              })
            }
          >
            {frame.scenarioCards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.label}
              </option>
            ))}
          </select>
        </label>
        <span className="badge-sim">模拟演示</span>
        <button type="button" className="ghost" onClick={() => dispatch({ type: "restart" })}>
          重新开始
        </button>
      </header>

      <div className="scenario-cards">
        {frame.scenarioCards.map((card) => (
          <button
            key={card.id}
            type="button"
            className={card.id === frame.scenarioId ? "is-current" : ""}
            onClick={() => dispatch({ type: "selectScenario", scenarioId: card.id })}
          >
            <strong>{card.label}</strong>
            <span>{card.summary}</span>
          </button>
        ))}
      </div>

      <SummaryBar frame={frame} />

      <div className="workspace">
        <GraphPanel key={frame.runId} frame={frame} dispatch={dispatch} />
        <DetailPanel frame={frame} dispatch={dispatch} />
      </div>

      {frame.status === "ended" ? (
        <div className="end-actions">
          <button
            type="button"
            onClick={() => {
              const key = frame.focusVisitKey;
              const visit = frame.visits.find((item) => item.key === key) ?? frame.visits.at(-1);
              if (visit) {
                dispatch({ type: "selectNode", stepId: visit.stepId, visitKey: visit.key });
              }
            }}
          >
            回看这一步
          </button>
          <span>换个情景可从上方卡片重新选择。</span>
        </div>
      ) : null}

      <Controls frame={frame} dispatch={dispatch} />
      <p className="footnote">刷新后回到预设首屏，不保存业务数据。本页为模拟演示。</p>
    </div>
  );
}
