import type {
  ChatMessage,
  Claim,
  DraftView,
  Fact,
  MessageSegment,
  Plan,
  PlanEvent,
  Projection,
  TeachingCompare,
} from "../../types/contract";
import { verifyDraft } from "./verify";

function isFactPayload(
  event: PlanEvent,
): event is PlanEvent & { payload: { factId: string; value: string; source: string; parents: readonly string[]; unit?: string } } {
  return event.kind === "fact";
}

function applyEvent(
  state: Projection,
  event: PlanEvent,
  messages: Map<string, ChatMessage>,
): void {
  switch (event.kind) {
    case "user_message":
      if ("text" in event.payload) {
        state.messages.push({
          id: "user-question",
          role: "employee",
          segments: [{ kind: "text", text: event.payload.text }],
        });
      }
      break;
    case "assistant_prompt":
      if ("text" in event.payload) {
        state.messages.push({
          id: "assistant-prompt",
          role: "assistant",
          segments: [{ kind: "text", text: event.payload.text }],
        });
      }
      break;
    case "user_supplement":
      if ("text" in event.payload) {
        state.messages.push({
          id: "user-supplement",
          role: "employee",
          segments: [{ kind: "text", text: event.payload.text }],
        });
      }
      break;
    case "fact":
      if (isFactPayload(event)) {
        const fact: Fact = {
          id: event.payload.factId,
          value: event.payload.value,
          unit: event.payload.unit,
          source: event.payload.source,
          parents: event.payload.parents,
        };
        state.facts = [...state.facts.filter((item) => item.id !== fact.id), fact];
      }
      break;
    case "draft":
      if ("fields" in event.payload && "complete" in event.payload) {
        const draft: DraftView = {
          complete: event.payload.complete,
          fields: event.payload.fields,
          status: "pending",
        };
        state.draft = draft;
      }
      break;
    case "verify_block":
      if ("wrongValue" in event.payload && "correctValue" in event.payload) {
        const result = verifyDraft(state.draft, state.facts);
        const compare: TeachingCompare = {
          wrongValue: event.payload.wrongValue,
          correctValue: event.payload.correctValue,
          label: "已拦截",
        };
        state.teachingCompare = compare;
        state.verifyPassed = false;
        if (state.draft) {
          state.draft = { ...state.draft, status: "blocked" };
        }
        if (result.passed) {
          state.notes = [...state.notes, "拦截事件已提交，运行时复核未发现字段冲突"];
        }
      }
      break;
    case "verify_pass": {
      const result = verifyDraft(state.draft, state.facts);
      if (result.passed) {
        state.verifyPassed = true;
        if (state.draft) {
          state.draft = { ...state.draft, status: "passed" };
        }
      } else {
        state.verifyPassed = false;
        if (state.draft) {
          state.draft = { ...state.draft, status: "blocked" };
        }
        state.notes = [...state.notes, `运行时核验未通过：${result.reasons.join("；")}`];
      }
      break;
    }
    case "deliver_sentence":
      if ("messageId" in event.payload && "segments" in event.payload) {
        const message: ChatMessage = {
          id: event.payload.messageId,
          role: "assistant",
          segments: event.payload.segments as readonly MessageSegment[],
        };
        messages.set(message.id, message);
        state.messages = [
          ...state.messages.filter((item) => item.role === "employee" || item.id === "assistant-prompt"),
          ...messages.values(),
        ];
      }
      break;
    case "claim":
      if ("claimId" in event.payload && "factId" in event.payload) {
        const claim: Claim = {
          id: event.payload.claimId,
          factId: event.payload.factId,
          visitKeys: event.payload.visitKeys,
          target: event.payload.target,
          label: event.payload.label,
        };
        state.claims = [...state.claims.filter((item) => item.id !== claim.id), claim];
      }
      break;
    case "token":
      if ("token" in event.payload) {
        state.generatedTokens = [...state.generatedTokens, event.payload.token];
      }
      break;
    case "note":
      if ("text" in event.payload) {
        state.notes = [...state.notes, event.payload.text];
      }
      break;
    default:
      break;
  }
}

export function project(plan: Plan, playheadMs: number): Projection {
  const state: Projection = {
    facts: [],
    messages: [],
    claims: [],
    activeVisitKeys: [],
    completedVisitKeys: [],
    draft: null,
    teachingCompare: null,
    generatedTokens: [],
    notes: [],
    verifyPassed: false,
  };
  const delivered = new Map<string, ChatMessage>();
  const due = plan.events.filter((event) => event.atMs <= playheadMs);
  for (const event of due) {
    applyEvent(state, event, delivered);
  }
  state.activeVisitKeys = plan.visits
    .filter((visit) => visit.startMs <= playheadMs && playheadMs < visit.endMs)
    .map((visit) => visit.key);
  state.completedVisitKeys = plan.visits
    .filter((visit) => visit.endMs <= playheadMs)
    .map((visit) => visit.key);
  return state;
}

export function factValue(projection: Projection, factId: string): string | undefined {
  return projection.facts.find((fact) => fact.id === factId)?.value;
}

export { verifyDraft } from "./verify";
export { evaluateMerge, MERGE_SAMPLES } from "./merge";
