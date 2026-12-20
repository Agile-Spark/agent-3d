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
    <div className="app-shell">
      <GraphPanel frame={frame} dispatch={dispatch} />

      <div className="overlay overlay-top">
        <div className="overlay-card scenario-switch" role="group" aria-label="切情景">
          {frame.scenarioCards.map((card) => (
            <button
              key={card.id}
              type="button"
              className={card.id === frame.scenarioId ? "is-current" : ""}
              onClick={() => dispatch({ type: "selectScenario", scenarioId: card.id as ScenarioId })}
            >
              {card.id} {card.label}
            </button>
          ))}
        </div>
        <span className="badge-sim">模拟演示</span>
        <SummaryBar frame={frame} />
      </div>

      <div className="overlay overlay-bottom">
        {frame.controls.canSupplement ? (
          <button type="button" className="overlay-card supplement-btn" onClick={() => dispatch({ type: "supplement" })}>
            补充 TR-042
          </button>
        ) : null}
        <Controls frame={frame} dispatch={dispatch} />
      </div>

      <DetailPanel frame={frame} dispatch={dispatch} />
    </div>
  );
}
