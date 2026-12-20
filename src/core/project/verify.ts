import type { DraftView, Fact } from "../../types/contract";

export interface FieldCheck {
  name: string;
  value: string;
  source: string;
  ok: boolean;
  note: string;
}

export interface VerifyResult {
  passed: boolean;
  complete: boolean;
  checks: FieldCheck[];
  reasons: string[];
}

const FACT_SOURCES = new Set([
  "A.status",
  "A.applicationId",
  "B.limit",
  "B.clause",
  "C.delta",
  "C.formula",
]);

const ALLOWED_ABSENCE_SOURCES = new Set(["检索", "工具超时"]);

function factById(facts: readonly Fact[], id: string): Fact | undefined {
  return facts.find((item) => item.id === id);
}

function containsFactValue(fieldValue: string, fact: Fact): boolean {
  if (fieldValue.includes(fact.value)) {
    return true;
  }
  const unit = fact.unit ?? "";
  return unit.length > 0 && fieldValue.includes(`${fact.value} ${unit}`);
}

function unitMismatch(field: { name: string; value: string }, fact: Fact | undefined): boolean {
  if (!fact?.unit) {
    return false;
  }
  if (!field.name.includes("差额") && !field.name.includes("上限") && !field.name.includes("住宿")) {
    return false;
  }
  if (field.value.includes("未找到") || field.value.includes("暂时无法")) {
    return false;
  }
  return !field.value.includes(fact.unit);
}

export function verifyDraft(
  draft: DraftView | null,
  facts: readonly Fact[],
): VerifyResult {
  const reasons: string[] = [];
  const checks: FieldCheck[] = [];
  if (!draft) {
    return {
      passed: false,
      complete: false,
      checks,
      reasons: ["草稿缺失"],
    };
  }
  if (!draft.complete) {
    reasons.push("草稿不完整");
  }
  if (draft.fields.length === 0) {
    reasons.push("草稿没有可核对字段");
  }

  const colleague = facts.some(
    (fact) => fact.value.includes("TR-099") || fact.source.includes("同事"),
  );
  if (colleague) {
    reasons.push("授权范围不含同事记录");
  }

  for (const field of draft.fields) {
    let ok = true;
    let note = "字段、来源与已确认事实一致";
    if (!field.name.trim() || !field.value.trim() || !field.source.trim()) {
      ok = false;
      note = "缺来源或字段不完整";
    } else if (field.source === "草稿") {
      ok = false;
      note = "草稿自引，尚未连回已确认事实";
    } else if (FACT_SOURCES.has(field.source)) {
      const fact = factById(facts, field.source);
      if (!fact) {
        ok = false;
        note = `来源 ${field.source} 尚未提交`;
      } else if (!containsFactValue(field.value, fact)) {
        ok = false;
        note = `字段值与 ${field.source} 不一致`;
      } else if (unitMismatch(field, fact)) {
        ok = false;
        note = `单位与 ${field.source} 不符`;
      }
    } else if (ALLOWED_ABSENCE_SOURCES.has(field.source)) {
      if (field.source === "检索" && factById(facts, "B.limit")) {
        ok = false;
        note = "已有制度事实时不得用来源「检索」代替原句";
      }
      if (field.source === "工具超时" && factById(facts, "A.status")) {
        ok = false;
        note = "已有审批事实时不得写成工具超时";
      }
    } else if (field.source === "U" || field.source === "员工输入") {
      note = "报价来自员工输入，留给计算核对";
    } else {
      ok = false;
      note = `无法授权的来源 ${field.source}`;
    }

    if (field.value.includes("TR-099") || field.value.includes("同事")) {
      ok = false;
      note = "当前账号只能核对本申请授权字段";
    }

    checks.push({
      name: field.name,
      value: field.value,
      source: field.source,
      ok,
      note,
    });
    if (!ok) {
      reasons.push(`${field.name}：${note}`);
    }
  }

  const delta = factById(facts, "C.delta");
  const deltaField = draft.fields.find((field) => field.name.includes("差额"));
  if (delta && deltaField && !containsFactValue(deltaField.value, delta)) {
    reasons.push("草稿差额与已计算事实不一致");
  }

  return {
    passed: reasons.length === 0 && checks.every((item) => item.ok),
    complete: draft.complete,
    checks,
    reasons,
  };
}
