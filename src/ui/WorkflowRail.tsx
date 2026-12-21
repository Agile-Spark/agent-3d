import { STEPS } from "../content/steps";
import type { Frame, StageId, VisitStatus } from "../types/contract";
import { statusGlyph } from "./chainView";
import { stageDisplayStatus, supplemented } from "./present";

interface Props {
  frame: Frame;
}

const STAGE_SUMMARIES: Record<StageId, string> = {
  1: "校验输入，绑定会话身份",
  2: "识别任务，检查所需条件",
  3: "03A 查询单据 / 03B 检索制度",
  4: "等待已选分支，核对口径",
  5: "根据上下文逐步生成",
  6: "检查三处断言再交付",
};

function stageStatus(frame: Frame, stageId: StageId, status: VisitStatus): VisitStatus | "waiting" {
  if (frame.status === "waiting" && stageId === 2) {
    return "waiting";
  }
  return stageDisplayStatus(frame, status);
}

function stageWord(status: VisitStatus | "waiting"): string {
  switch (status) {
    case "active":
      return "执行中";
    case "done":
      return "完成";
    case "waiting":
      return "待补充";
    case "skipped":
      return "绕过";
    case "blocked":
      return "受阻";
    case "failed":
      return "失败";
    default:
      return "待执行";
  }
}

function liveNodes(frame: Frame, stageId: StageId): string {
  const live = frame.activeVisits.filter((visit) => STEPS[visit.stepId].stage === stageId);
  if (live.length === 0) {
    return "";
  }
  return live
    .map((visit) => `${visit.stepId} ${STEPS[visit.stepId].title}${visit.attempt > 1 ? " · 第 2 次" : ""}`)
    .join(" / ");
}

function stageDetail(frame: Frame, stageId: StageId, status: VisitStatus | "waiting"): string {
  if (status === "waiting") {
    return "P3 缺少出差申请编号";
  }
  const live = liveNodes(frame, stageId);
  if (live) {
    return live;
  }
  if (status === "blocked" && stageId > 2) {
    return frame.status === "waiting" ? "待补充单号后解锁" : "需提供单号后执行";
  }
  if (frame.status === "waiting" && stageId > 2) {
    return "待补充单号后继续";
  }
  if (status === "skipped" && stageId === 5) {
    return "未进入草稿生成";
  }
  if (status === "skipped") {
    return "本情景未进入该阶段";
  }
  if (stageId === 3) {
    const tool = frame.graphNodes.some((node) => node.lane === "tool" && node.reachable);
    const retrieval = frame.graphNodes.some((node) => node.lane === "retrieval" && node.reachable);
    if (frame.status !== "ready" && tool && !retrieval) {
      return "03A 仅查询本人单据";
    }
    if (frame.status !== "ready" && !tool && retrieval) {
      return "03B 仅检索制度";
    }
  }
  return STAGE_SUMMARIES[stageId];
}

function readout(frame: Frame): { title: string; text: string; compare?: string } {
  if (frame.status === "ready") {
    return { title: "从员工的问题开始", text: "两路查证后计算差额，答案可追溯到来源。" };
  }
  if (frame.status === "waiting") {
    return { title: "P3 · 缺少出差申请编号", text: frame.waitPoint?.reason ?? "当前请求已挂起，补充单号后，只查询本人的申请。" };
  }
  if (frame.status === "ended") {
    if (frame.teachingCompare) {
      return {
        title: "V1 · 核验拦截",
        text: "草稿与已核对事实不一致，改用安全模板。",
        compare: `已拦截 草稿 ${frame.teachingCompare.wrongValue} 元 → 核对后 ${frame.teachingCompare.correctValue} 元`,
      };
    }
    return { title: "回复已交付", text: "可点选节点回看本轮现场，或重播当前情景。" };
  }
  if (supplemented(frame) && frame.activeVisits.some((visit) => visit.stepId === "P3")) {
    return { title: "P3 · 已补充 TR-042", text: "已解除等待，本次只查本人申请。" };
  }
  const live = frame.activeVisits
    .map((visit) => `${visit.stepId} ${STEPS[visit.stepId].title}${visit.attempt > 1 ? " · 第 2 次" : ""}`)
    .join(" / ");
  if (live) {
    const lanes = new Set(frame.activeVisits.map((visit) => STEPS[visit.stepId].lane));
    if (lanes.has("tool") && lanes.has("retrieval")) {
      return { title: "03 · 并行查证", text: live };
    }
    const first = frame.activeVisits[0];
    if (first) {
      return {
        title: `${first.stepId} · ${STEPS[first.stepId].title}${first.attempt > 1 ? " · 第 2 次" : ""}`,
        text: live,
      };
    }
    return { title: "当前现场", text: frame.narration };
  }
  return { title: "当前现场", text: frame.narration };
}

export function WorkflowRail({ frame }: Props) {
  const summary = readout(frame);
  return (
    <aside className="side-rail" aria-label="工作流与节点详情">
      <div className="aside-head">
        <h2>工作流</h2>
        <span>6 个在线阶段</span>
      </div>
      <ol className="stage-list">
        {frame.stages.map((stage) => {
          const status = stageStatus(frame, stage.id, stage.status);
          const current = status === "active" || status === "waiting";
          return (
            <li
              key={stage.id}
              className={`stage-row status-${status}`}
              aria-current={current ? "step" : undefined}
            >
              <code>{String(stage.id).padStart(2, "0")}</code>
              <b>{stage.title}</b>
              <span className="stage-state">
                {statusGlyph(status === "waiting" ? "waiting" : status)} {stageWord(status)}
              </span>
              <small>{stageDetail(frame, stage.id, status)}</small>
            </li>
          );
        })}
      </ol>
      <div className="stage-readout">
        <b>{summary.title}</b>
        <p>{summary.text}</p>
        {summary.compare ? <p className="detail-compare">{summary.compare}</p> : null}
      </div>
    </aside>
  );
}
