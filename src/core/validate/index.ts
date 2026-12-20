import { ONLINE_STEP_IDS, STEPS } from "../../content/steps";
import { FIXTURES } from "../../content/fixtures";
import { buildPlan, defaultConfirmed } from "../plan";
import type { Plan, ScenarioId, Visit } from "../../types/contract";

export interface ValidationIssue {
  scenarioId: string;
  stepId: string;
  message: string;
}

function overlap(a: Visit, b: Visit): boolean {
  return a.startMs < b.endMs && b.startMs < a.endMs;
}

export function validatePlan(plan: Plan): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const keys = new Set<string>();
  for (const visit of plan.visits) {
    if (!ONLINE_STEP_IDS.includes(visit.stepId) || !STEPS[visit.stepId]) {
      issues.push({
        scenarioId: plan.scenarioId,
        stepId: visit.stepId,
        message: "引用了未知步骤",
      });
      continue;
    }
    if (keys.has(visit.key)) {
      issues.push({
        scenarioId: plan.scenarioId,
        stepId: visit.stepId,
        message: `重复实例键 ${visit.key}`,
      });
    }
    keys.add(visit.key);
    if (visit.endMs - visit.startMs <= 0) {
      issues.push({
        scenarioId: plan.scenarioId,
        stepId: visit.stepId,
        message: "时长必须为正",
      });
    }
    if (visit.attempt > 2) {
      issues.push({
        scenarioId: plan.scenarioId,
        stepId: visit.stepId,
        message: "重试超过一次",
      });
    }
  }

  const byLane = new Map<string, Visit[]>();
  for (const visit of plan.visits) {
    const step = STEPS[visit.stepId];
    if (!step) {
      continue;
    }
    const lane = step.lane;
    const list = byLane.get(lane) ?? [];
    list.push(visit);
    byLane.set(lane, list);
  }
  for (const visits of byLane.values()) {
    for (let i = 0; i < visits.length; i += 1) {
      for (let j = i + 1; j < visits.length; j += 1) {
        const left = visits[i];
        const right = visits[j];
        if (left && right && overlap(left, right)) {
          issues.push({
            scenarioId: plan.scenarioId,
            stepId: left.stepId,
            message: `同轨重叠 ${left.key} 与 ${right.key}`,
          });
        }
      }
    }
  }

  const visitByKey = new Map(plan.visits.map((visit) => [visit.key, visit]));
  const seenFacts = new Set<string>();
  for (const event of plan.events) {
    const visit = visitByKey.get(event.visitKey);
    if (!visit) {
      issues.push({
        scenarioId: plan.scenarioId,
        stepId: event.visitKey,
        message: "事件引用了不存在的实例",
      });
      continue;
    }
    if (event.atMs < visit.startMs || event.atMs > visit.endMs) {
      issues.push({
        scenarioId: plan.scenarioId,
        stepId: visit.stepId,
        message: `事件越界 ${event.kind} @ ${event.atMs}`,
      });
    }
    if (event.kind === "fact" && "parents" in event.payload && "factId" in event.payload) {
      seenFacts.add(event.payload.factId);
      if (event.payload.factId === "C.delta") {
        for (const parent of event.payload.parents) {
          if (parent === "B.limit" && !seenFacts.has("B.limit")) {
            issues.push({
              scenarioId: plan.scenarioId,
              stepId: visit.stepId,
              message: "先用后有源：C 依赖的上限尚未提交",
            });
          }
        }
      }
    }
    if (event.kind === "claim" && "claimId" in event.payload) {
      if (!seenFacts.has(event.payload.factId) && event.payload.factId !== "U.price") {
        issues.push({
          scenarioId: plan.scenarioId,
          stepId: visit.stepId,
          message: `先用后有源：断言引用 ${event.payload.factId}`,
        });
      }
    }
  }

  if (plan.scenarioId === "S2") {
    const fixture = FIXTURES.S2;
    if (fixture.colleagueRecord !== null) {
      issues.push({
        scenarioId: "S2",
        stepId: "T2",
        message: "S2 不得持有同事记录",
      });
    }
    if (plan.visits.some((visit) => visit.stepId === "T3" || visit.stepId === "T4")) {
      issues.push({
        scenarioId: "S2",
        stepId: "T2",
        message: "S2 拒绝后不得查询",
      });
    }
  }

  return issues;
}

export function allPlans(): Plan[] {
  const ids: ScenarioId[] = ["S0", "S1", "S2", "S3", "S4", "S5"];
  const plans = ids.map((id) => buildPlan(defaultConfirmed(id)));
  plans.push(
    buildPlan({ scenarioId: "S1", supplementedApplicationId: "TR-042" }),
  );
  return plans;
}

export function validateAll(): ValidationIssue[] {
  return allPlans().flatMap((plan) => validatePlan(plan));
}

export function mutateAndValidate(
  plan: Plan,
  mutate: (draft: Plan) => void,
): ValidationIssue[] {
  const draft: Plan = structuredClone(plan);
  mutate(draft);
  return validatePlan(draft);
}

export function validateUnknownStep(plan: Plan): ValidationIssue[] {
  const draft = structuredClone(plan);
  const first = draft.visits[0];
  if (!first) {
    return [];
  }
  const broken = {
    ...draft,
    visits: [{ ...first, stepId: "ZZ" }, ...draft.visits.slice(1)],
  };
  return validatePlan(broken as unknown as Plan);
}
