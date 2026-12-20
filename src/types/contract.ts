export type ScenarioId = "S0" | "S1" | "S2" | "S3" | "S4" | "S5";

export type OnlineStepId =
  | "I1"
  | "I2"
  | "I3"
  | "P1"
  | "P2"
  | "P3"
  | "P4"
  | "T1"
  | "T2"
  | "T3"
  | "T4"
  | "R1"
  | "R2"
  | "R3"
  | "R4"
  | "R5"
  | "R6"
  | "M1"
  | "M2"
  | "M3"
  | "M4"
  | "G1"
  | "G2"
  | "G3"
  | "G4"
  | "G5"
  | "G6"
  | "G7"
  | "G8"
  | "V1"
  | "V2"
  | "V3";

export type OfflineStepId = "K1" | "K2" | "K3" | "K4" | "K5";
export type StepId = OnlineStepId | OfflineStepId;

export type StageId = 1 | 2 | 3 | 4 | 5 | 6;
export type Lane =
  | "intake"
  | "route"
  | "tool"
  | "retrieval"
  | "merge"
  | "generate"
  | "deliver"
  | "offline";

export type SceneKind =
  | "receive"
  | "route"
  | "tool"
  | "retrieval"
  | "merge"
  | "generation"
  | "verification"
  | "offline"
  | "graph";

export type Rate = 0.5 | 1 | 2;
export type PlayerStatus = "ready" | "playing" | "paused" | "waiting" | "ended";
export type VisitStatus =
  | "pending"
  | "active"
  | "done"
  | "waiting"
  | "failed"
  | "skipped"
  | "blocked";

export interface StepDef {
  id: StepId;
  stage: StageId | 0;
  lane: Lane;
  title: string;
  explanation: string;
  scene: SceneKind;
  durationMs: number;
  input: string;
  action: string;
  output: string;
  destination: string;
  stateChanges: readonly string[];
  principleSteps?: readonly string[];
}

export interface SessionView {
  company: string;
  role: string;
  readable: readonly string[];
}

export interface ScenarioCard {
  id: ScenarioId;
  label: string;
  question: string;
  summary: string;
}

export interface ConfirmedInput {
  scenarioId: ScenarioId;
  supplementedApplicationId: "TR-042" | null;
}

export interface Visit {
  key: string;
  stepId: OnlineStepId;
  startMs: number;
  endMs: number;
  outcome: string;
  reason: string;
  attempt: number;
}

export type EventKind =
  | "user_message"
  | "assistant_prompt"
  | "user_supplement"
  | "fact"
  | "draft"
  | "verify_block"
  | "verify_pass"
  | "deliver_sentence"
  | "claim"
  | "token"
  | "note";

export interface UserMessagePayload {
  text: string;
}

export interface AssistantPromptPayload {
  text: string;
}

export interface UserSupplementPayload {
  text: string;
}

export interface FactPayload {
  factId: string;
  value: string;
  unit?: string;
  source: string;
  parents: readonly string[];
}

export interface DraftPayload {
  complete: boolean;
  fields: readonly { name: string; value: string; source: string }[];
  teachingWrongValue?: string;
}

export interface VerifyBlockPayload {
  reason: string;
  wrongValue: string;
  correctValue: string;
}

export interface VerifyPassPayload {
  summary: string;
}

export interface DeliverSentencePayload {
  messageId: string;
  segments: readonly MessageSegment[];
}

export interface ClaimPayload {
  claimId: string;
  factId: string;
  visitKeys: readonly string[];
  target: string;
  label: string;
}

export interface TokenPayload {
  round: 1 | 2;
  token: string;
}

export interface NotePayload {
  text: string;
}

export type EventPayload =
  | UserMessagePayload
  | AssistantPromptPayload
  | UserSupplementPayload
  | FactPayload
  | DraftPayload
  | VerifyBlockPayload
  | VerifyPassPayload
  | DeliverSentencePayload
  | ClaimPayload
  | TokenPayload
  | NotePayload;

export interface PlanEvent {
  atMs: number;
  visitKey: string;
  kind: EventKind;
  payload: EventPayload;
  order: number;
}

export interface Plan {
  scenarioId: ScenarioId;
  confirmed: ConfirmedInput;
  visits: Visit[];
  events: PlanEvent[];
  durationMs: number;
  stageStops: number[];
  stepStops: number[];
  waitPoint?: { atMs: number; reason: string };
  skippedStages: StageId[];
}

export interface Fact {
  id: string;
  value: string;
  unit?: string;
  source: string;
  parents: readonly string[];
}

export type MessageSegment =
  | { kind: "text"; text: string }
  | { kind: "claim"; text: string; claimId: string };

export interface ChatMessage {
  id: string;
  role: "employee" | "assistant";
  segments: readonly MessageSegment[];
}

export interface Claim {
  id: string;
  factId: string;
  visitKeys: readonly string[];
  target: string;
  label: string;
}

export interface DraftView {
  complete: boolean;
  fields: readonly { name: string; value: string; source: string }[];
  status: "pending" | "blocked" | "passed";
}

export interface TeachingCompare {
  wrongValue: string;
  correctValue: string;
  label: "已拦截";
}

export interface Projection {
  facts: Fact[];
  messages: ChatMessage[];
  claims: Claim[];
  activeVisitKeys: string[];
  completedVisitKeys: string[];
  draft: DraftView | null;
  teachingCompare: TeachingCompare | null;
  generatedTokens: string[];
  notes: string[];
  verifyPassed: boolean;
}

export interface VisitView {
  key: string;
  stepId: OnlineStepId;
  title: string;
  status: VisitStatus;
  attempt: number;
  startMs: number;
  endMs: number;
  localProgress: number;
  outcome: string;
  reason: string;
}

export interface GraphNodeView {
  stepId: OnlineStepId;
  title: string;
  stage: StageId;
  lane: Lane;
  status: VisitStatus;
  attempt: number;
  visitKeys: readonly string[];
  reachable: boolean;
  explanation: string;
}

export interface StageView {
  id: StageId;
  title: string;
  status: VisitStatus;
}

export interface ControlState {
  canSend: boolean;
  canPause: boolean;
  canResume: boolean;
  canStep: boolean;
  canSeek: boolean;
  canReplay: boolean;
  canSupplement: boolean;
  canChangeRate: boolean;
}

export interface SceneView {
  kind: SceneKind;
  title: string;
  principle: boolean;
  localStepIndex: number;
  localStepCount: number;
  localSteps: readonly string[];
  localProgress: number;
  frozen: boolean;
}

export interface DetailView {
  visitKey: string | null;
  stepId: StepId | null;
  title: string;
  explanation: string;
  input: string;
  action: string;
  output: string;
  destination: string;
  stateChanges: readonly string[];
  status: VisitStatus;
  localProgress: number;
  blockedReason: string | null;
  outputReady: boolean;
}

export interface EvidenceView {
  claimId: string;
  title: string;
  facts: readonly Fact[];
  highlight: string;
}

export interface InspectionState {
  mode: "principle" | "offline";
  stepIndex: number;
}

export interface Frame {
  price: number | null;
  retrievalIds: readonly string[];
  status: PlayerStatus;
  scenarioId: ScenarioId;
  scenarioCards: readonly ScenarioCard[];
  question: string;
  session: SessionView;
  playheadMs: number;
  durationMs: number;
  rate: Rate;
  runId: string;
  expanded: boolean;
  stages: readonly StageView[];
  graphNodes: readonly GraphNodeView[];
  activeVisits: readonly VisitView[];
  visits: readonly VisitView[];
  messages: readonly ChatMessage[];
  facts: readonly Fact[];
  claims: readonly Claim[];
  scene: SceneView;
  detail: DetailView;
  evidence: EvidenceView | null;
  controls: ControlState;
  focusVisitKey: string | null;
  inspection: InspectionState | null;
  badges: { simulated: true; principle: boolean };
  waitPoint?: { atMs: number; reason: string };
  narration: string;
  teachingCompare: TeachingCompare | null;
  draft: DraftView | null;
  highlightPath: readonly string[];
  generatedTokens: readonly string[];
}

export type PlayerCommand =
  | { type: "selectScenario"; scenarioId: ScenarioId }
  | { type: "send" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "setRate"; rate: Rate }
  | { type: "seek"; atMs: number }
  | { type: "step"; direction: -1 | 1 }
  | { type: "replay" }
  | { type: "restart" }
  | { type: "supplement" }
  | { type: "selectNode"; stepId: OnlineStepId; visitKey?: string }
  | { type: "selectOffline"; stepId: OfflineStepId }
  | { type: "selectClaim"; claimId: string }
  | { type: "closeEvidence" }
  | { type: "openPrinciple" }
  | { type: "openOffline"; stepId?: OfflineStepId }
  | { type: "closeInspection" }
  | { type: "localStep"; direction: -1 | 1 }
  | { type: "setExpanded"; expanded: boolean }
  | { type: "tick"; nowMs: number; runId: string }
  | { type: "hidePage" };

export interface PlayerState {
  scenarioId: ScenarioId;
  confirmed: ConfirmedInput;
  runId: string;
  runSeq: number;
  status: PlayerStatus;
  playheadMs: number;
  rate: Rate;
  expanded: boolean;
  focusVisitKey: string | null;
  selectedOfflineStepId: OfflineStepId | null;
  manualFocus: boolean;
  evidenceClaimId: string | null;
  inspection: InspectionState | null;
  inspectionReturnStatus: PlayerStatus | null;
  anchorNowMs: number | null;
  anchorPlayheadMs: number;
  dwellElapsedMs: number;
  lastTickNowMs: number | null;
}
