import type { ScenarioId } from "../types/contract";

export interface ScenarioFixture {
  id: ScenarioId;
  applicationId: string | null;
  city: string | null;
  price: number | null;
  colleagueRecord: null;
  lodgingClauseAvailable: boolean;
  toolTimeout: boolean;
  unauthorized: boolean;
  badDraft: boolean;
  missingApplicationId: boolean;
}

export const FIXTURES: Record<ScenarioId, ScenarioFixture> = {
  S0: {
    id: "S0",
    applicationId: "TR-042",
    city: "上海",
    price: 650,
    colleagueRecord: null,
    lodgingClauseAvailable: true,
    toolTimeout: false,
    unauthorized: false,
    badDraft: false,
    missingApplicationId: false,
  },
  S1: {
    id: "S1",
    applicationId: null,
    city: null,
    price: null,
    colleagueRecord: null,
    lodgingClauseAvailable: true,
    toolTimeout: false,
    unauthorized: false,
    badDraft: false,
    missingApplicationId: true,
  },
  S2: {
    id: "S2",
    applicationId: "TR-099",
    city: null,
    price: null,
    colleagueRecord: null,
    lodgingClauseAvailable: true,
    toolTimeout: false,
    unauthorized: true,
    badDraft: false,
    missingApplicationId: false,
  },
  S3: {
    id: "S3",
    applicationId: "TR-042",
    city: "上海",
    price: 650,
    colleagueRecord: null,
    lodgingClauseAvailable: false,
    toolTimeout: false,
    unauthorized: false,
    badDraft: false,
    missingApplicationId: false,
  },
  S4: {
    id: "S4",
    applicationId: "TR-042",
    city: "上海",
    price: 650,
    colleagueRecord: null,
    lodgingClauseAvailable: true,
    toolTimeout: true,
    unauthorized: false,
    badDraft: false,
    missingApplicationId: false,
  },
  S5: {
    id: "S5",
    applicationId: "TR-042",
    city: "上海",
    price: 650,
    colleagueRecord: null,
    lodgingClauseAvailable: true,
    toolTimeout: false,
    unauthorized: false,
    badDraft: true,
    missingApplicationId: false,
  },
};

export const FACT_SOURCE = {
  U: "员工输入",
  S: "会话",
  A: "差旅系统 · 本人申请 TR-042",
  B: "《差旅管理办法》演示版 v3 §4.2",
  C: "规则计算",
} as const;

export const POLICY_SENTENCE =
  "普通员工在上海住宿，标准上限为每人每晚 600 元。";

export const LIMIT_YUAN = 600;
export const PRICE_YUAN = 650;
export const DELTA_YUAN = 50;
