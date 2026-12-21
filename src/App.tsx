import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import { assembleFrame } from "./player/frame";
import { createInitialState, reducePlayer } from "./player/reducer";
import type { PlayerCommand, ScenarioId, StepId } from "./types/contract";
import { Controls } from "./ui/Controls";
import { DetailPanel } from "./ui/DetailPanel";
import { GraphPanel } from "./ui/GraphPanel";
import { SummaryBar } from "./ui/SummaryBar";
import { WorkflowRail } from "./ui/WorkflowRail";

export default function App() {
  const [state, rawDispatch] = useReducer(reducePlayer, undefined, () =>
    createInitialState("S0"),
  );
  const frame = useMemo(() => assembleFrame(state), [state]);
  const [inspectId, setInspectId] = useState<StepId | null>(null);

  const dispatch = useCallback((command: PlayerCommand) => {
    rawDispatch(command);
    if (command.type === "selectNode" || command.type === "selectOffline") {
      setInspectId(command.stepId);
      return;
    }
    if (
      command.type === "setExpanded" ||
      command.type === "selectScenario" ||
      command.type === "send" ||
      command.type === "step" ||
      command.type === "resume" ||
      command.type === "supplement" ||
      command.type === "replay"
    ) {
      if (command.type !== "setExpanded" || !command.expanded) {
        setInspectId(null);
      }
    }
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
      <header className="site-header">
        <svg className="site-mark" aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 14h5l6-9h10M8 14l6 9h10M14 14h10" />
          <circle cx="4" cy="14" r="2" fill="#fff" />
          <path d="M20 2h5v6h-5zM20 11h5v6h-5zM20 20h5v6h-5z" fill="#16283e" />
        </svg>
        <h1>企业问答 Agent</h1>
        <span className="badge-sim">模拟演示</span>
        <nav className="scenario-switch" aria-label="切换情景">
          {frame.scenarioCards.map((card) => (
            <button
              key={card.id}
              type="button"
              className={card.id === frame.scenarioId ? "is-current" : ""}
              aria-pressed={card.id === frame.scenarioId}
              aria-label={`${card.id} ${card.label}`}
              onClick={() => dispatch({ type: "selectScenario", scenarioId: card.id as ScenarioId })}
            >
              <code>{card.id}</code>
              {card.label}
            </button>
          ))}
        </nav>
      </header>

      <SummaryBar frame={frame} />

      <main className="workspace">
        <GraphPanel frame={frame} dispatch={dispatch} inspectId={inspectId} />
        {frame.expanded ? (
          <DetailPanel frame={frame} dispatch={dispatch} inspectId={inspectId} />
        ) : (
          <WorkflowRail frame={frame} />
        )}
      </main>

      <Controls frame={frame} dispatch={dispatch} />
    </div>
  );
}
