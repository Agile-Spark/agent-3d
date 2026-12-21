import { describe, expect, it } from "vitest";
import { NODE_SPECS } from "../src/content/chain";
import { OFFLINE_STEP_IDS, ONLINE_STEP_IDS, STEPS } from "../src/content/steps";
import { assembleFrame } from "../src/player/frame";
import { reducePlayer } from "../src/player/reducer";
import { DETAIL_SECTION_ORDER, DETAIL_SECTION_TITLES, detailExtras } from "../src/ui/detailExtras";
import type { DetailSectionView } from "../src/ui/detailExtras";
import type { Frame, OfflineStepId, OnlineStepId, ScenarioId } from "../src/types/contract";
import { at } from "./helpers";

const FORBIDDEN = ["600", "650", "500", "已通过", "TR-042", "TR-099"];

function openOnline(scenario: ScenarioId, ms: number, stepId: OnlineStepId): Frame {
  return assembleFrame(reducePlayer(at(scenario, ms), { type: "selectNode", stepId }));
}

function focusAt(scenario: ScenarioId, ms: number, stepId: OnlineStepId, attempt = 1): Frame {
  return assembleFrame({
    ...at(scenario, ms),
    expanded: true,
    manualFocus: true,
    focusVisitKey: `${stepId}#${attempt}`,
  });
}

function openOffline(scenario: ScenarioId, ms: number, stepId: OfflineStepId): Frame {
  return assembleFrame(reducePlayer(at(scenario, ms), { type: "selectOffline", stepId }));
}

function sectionText(section: DetailSectionView): string {
  return [
    section.title,
    ...section.paragraphs,
    ...section.bullets,
    section.rule ?? "",
    ...(section.ops ?? []).map((op) => `${op.label}${op.fork ? ` ${op.fork.join(" ")}` : ""}`),
  ].join("\n");
}

function expectFourSections(frame: Frame, stepId: OfflineStepId | OnlineStepId) {
  const extras = detailExtras(frame, stepId);
  expect(extras.sections.map((section) => section.key)).toEqual([...DETAIL_SECTION_ORDER]);
  expect(extras.sections.map((section) => section.title)).toEqual(
    DETAIL_SECTION_ORDER.map((key) => DETAIL_SECTION_TITLES[key]),
  );
  expect(extras.sections.map((section) => section.title)).toEqual([
    "输入信息",
    "执行的逻辑介绍",
    "技术实现",
    "输出结果",
  ]);
  for (const section of extras.sections) {
    expect(sectionText(section).trim().length).toBeGreaterThan(0);
    expect(section.paragraphs.length + section.bullets.length).toBeGreaterThan(0);
  }
  return extras;
}

describe("节点详情四段式", () => {
  it("在线节点按固定顺序展示四段且每段有内容", () => {
    const cases: { scenario: ScenarioId; ms: number; stepId: OnlineStepId }[] = [
      { scenario: "S0", ms: 31000, stepId: "T4" },
      { scenario: "S0", ms: 35000, stepId: "R4" },
      { scenario: "S0", ms: 47000, stepId: "M1" },
      { scenario: "S0", ms: 75000, stepId: "G7" },
      { scenario: "S0", ms: 84000, stepId: "V2" },
      { scenario: "S4", ms: 40000, stepId: "T3" },
      { scenario: "S3", ms: 67000, stepId: "R6" },
      { scenario: "S5", ms: 80000, stepId: "V1" },
    ];
    for (const item of cases) {
      const frame = openOnline(item.scenario, item.ms, item.stepId);
      expectFourSections(frame, item.stepId);
    }
    expectFourSections(focusAt("S0", 33000, "T4"), "T4");
    expectFourSections(focusAt("S0", 79000, "G8"), "G8");
  });

  it("五个离线节点也按四段展示", () => {
    for (const stepId of OFFLINE_STEP_IDS) {
      const frame = openOffline("S0", 40000, stepId);
      const extras = expectFourSections(frame, stepId);
      expect(extras.sections[2]?.bullets.length).toBeGreaterThanOrEqual(1);
      expect(extras.sections[0]?.bullets.some((line) => line.includes("制度素材"))).toBe(true);
    }
  });

  it("技术实现覆盖全部 37 个节点且不编造结果值", () => {
    const ids = [...ONLINE_STEP_IDS, ...OFFLINE_STEP_IDS];
    expect(ids).toHaveLength(37);
    const moduleWords = [
      "buildPlan",
      "project(",
      "Projection",
      "Frame",
      "Plan.events",
      "StepDef",
      "NodeSpec",
      "NodeInterior",
      "content/",
      "core/project",
      "player/",
      "Visit",
      "fact 事件",
      "ScenarioFixture",
      "PlayerState",
      "evaluateMerge",
      "verifyDraft",
      "RETRIEVAL_CANDIDATES",
    ];
    for (const stepId of ids) {
      const tech = NODE_SPECS[stepId].tech;
      expect(tech.length).toBeGreaterThanOrEqual(2);
      const text = tech.join("\n");
      for (const item of tech) {
        expect(item.trim().length).toBeGreaterThan(10);
      }
      expect(moduleWords.some((word) => text.includes(word))).toBe(true);
      for (const bad of FORBIDDEN) {
        expect(text).not.toContain(bad);
      }
    }
  });

  it("逻辑说明保留解释、动作、分叉与判断规则", () => {
    const extras = detailExtras(openOnline("S0", 23000, "T2"), "T2");
    const logic = extras.sections[1];
    expect(logic?.paragraphs[0]).toContain("权限");
    expect(logic?.bullets[0]).toContain("本步动作");
    expect(logic?.ops?.length).toBeGreaterThan(0);
    expect(logic?.rule).toContain("拒绝");
    const logicText = logic ? sectionText(logic) : "";
    for (const bad of FORBIDDEN) {
      expect(logicText).not.toContain(bad);
    }
  });

  it("输出结果保留去向、状态变更、分支与模拟数据", () => {
    const extras = detailExtras(openOnline("S0", 33000, "M1"), "M1");
    const output = extras.sections[3];
    const outputText = output ? sectionText(output) : "";
    expect(outputText).toContain("去向");
    expect(outputText).toContain("变更后");
    expect(outputText).toContain("分支");
    expect(extras.simulatedData.some((line) => line.includes("A.status"))).toBe(true);
    expect(extras.beforeAfter.length).toBeGreaterThan(0);
    expect(extras.branchRetry.length).toBeGreaterThan(0);
  });

  it("输出事件未发生时输入与输出都不泄露结果值", () => {
    const before = detailExtras(openOnline("S0", 31000, "T4"), "T4");
    const beforeText = before.sections.map(sectionText).join("\n");
    expect(beforeText).not.toContain("上游事实 A.status");
    expect(beforeText).not.toContain("已通过");
    expect(before.sections[3]?.paragraphs[0]).not.toContain("A（");

    const after = detailExtras(focusAt("S0", 33000, "T4"), "T4");
    const afterText = after.sections.map(sectionText).join("\n");
    expect(afterText).toContain("上游事实 A.status = 已通过");
    expect(afterText).toContain("已通过");
  });

  it("召回候选、Token 与草稿只在对应事件生效后出现", () => {
    const recallBefore = detailExtras(openOnline("S0", 33000, "R4"), "R4");
    const recallBeforeText = recallBefore.sections.map(sectionText).join("\n");
    expect(recallBeforeText).not.toContain("召回候选");
    expect(recallBeforeText).not.toContain("sh-lodging");

    const recallAfter = detailExtras(openOnline("S0", 37000, "R5"), "R5");
    expect(recallAfter.sections.map(sectionText).join("\n")).toContain("召回候选");

    const tokenBefore = detailExtras(openOnline("S0", 72000, "G7"), "G7");
    expect(tokenBefore.sections.map(sectionText).join("\n")).not.toContain("已生成 Token");

    const tokenAfter = detailExtras(openOnline("S0", 75000, "G7"), "G7");
    expect(tokenAfter.sections.map(sectionText).join("\n")).toContain("已生成 Token");

    const draftBefore = detailExtras(openOnline("S0", 77000, "G8"), "G8");
    expect(draftBefore.sections.map(sectionText).join("\n")).not.toContain("草稿字段");

    const draftAfter = detailExtras(focusAt("S0", 79000, "G8"), "G8");
    expect(draftAfter.sections.map(sectionText).join("\n")).toContain("草稿字段");
  });

  it("被跳过或阻断的节点只解释原因，不展示虚假输出", () => {
    const skipped = detailExtras(openOnline("S2", 20000, "R1"), "R1");
    expect(skipped.sections).toHaveLength(4);
    expect(skipped.sections[3]?.paragraphs).toEqual(["—"]);
    const skippedText = skipped.sections.map(sectionText).join("\n");
    expect(skippedText).toContain("未选择");
    expect(skippedText).not.toContain("B.limit");
    expect(skippedText).not.toContain("召回候选");

    const waiting = detailExtras(openOnline("S1", 17000, "T1"), "T1");
    const waitingText = waiting.sections.map(sectionText).join("\n");
    expect(waiting.sections[3]?.paragraphs).toEqual(["—"]);
    expect(waitingText).toContain("补充");
    expect(waitingText).not.toContain("A.status");
    expect(waiting.sections[0]?.paragraphs[0]).toContain("没有执行");
    expect(waiting.sections[1]?.ops?.length).toBeGreaterThan(0);
    expect(waiting.sections[2]?.bullets.length).toBeGreaterThan(0);
  });

  it("P3 等待补充时只说明等待原因", () => {
    const frame = focusAt("S1", 17000, "P3");
    expect(frame.status).toBe("waiting");
    const extras = detailExtras(frame, "P3");
    const text = extras.sections.map(sectionText).join("\n");
    expect(text).toContain("等待");
    expect(text).toContain("补充");
    expect(extras.sections[3]?.paragraphs.join("")).not.toContain("已通过");
  });

  it("静态逻辑说明不在未揭示时出现审批结论", () => {
    const active = detailExtras(openOnline("S0", 31000, "T4"), "T4");
    const logicText = active.sections[1] ? sectionText(active.sections[1]) : "";
    expect(logicText).not.toContain("已通过");
    expect(logicText).toContain("审批状态");

    const done = detailExtras(focusAt("S0", 33000, "T4"), "T4");
    const doneLogic = done.sections[1] ? sectionText(done.sections[1]) : "";
    expect(doneLogic).not.toContain("已通过");
  });

  it("内容底稿的静态说明本身不含结果值", () => {
    for (const stepId of [...ONLINE_STEP_IDS, ...OFFLINE_STEP_IDS]) {
      const text = [
        STEPS[stepId].explanation,
        STEPS[stepId].action,
        NODE_SPECS[stepId].judge,
        ...NODE_SPECS[stepId].tech,
      ].join("\n");
      for (const bad of FORBIDDEN) {
        expect(text).not.toContain(bad);
      }
    }
  });
});
