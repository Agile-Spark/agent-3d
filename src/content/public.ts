import type { ScenarioCard, ScenarioId, SessionView } from "../types/contract";

export const SESSION_PUBLIC: SessionView = {
  company: "虚构企业甲",
  role: "普通员工",
  readable: ["本人单据", "企业公开制度"],
};

export const SCENARIO_CARDS: readonly ScenarioCard[] = [
  {
    id: "S0",
    label: "正常问答",
    question: "我的出差申请 TR-042 批了吗？上海酒店每晚 650 元，超标吗？",
    summary: "两路查证后计算差额，答案可追溯到来源。",
  },
  {
    id: "S1",
    label: "缺少单号",
    question: "我的出差申请批了吗？",
    summary: "先追问出差申请编号，补充后只查本人单据。",
  },
  {
    id: "S2",
    label: "无权查询",
    question: "查一下同事的申请 TR-099 批了吗？",
    summary: "当前账号只能查询本人申请，拒绝后不重试。",
  },
  {
    id: "S3",
    label: "证据不足",
    question: "我的出差申请 TR-042 批了吗？上海酒店每晚 650 元，超标吗？",
    summary: "审批可确认，但找不到适用的上海住宿标准。",
  },
  {
    id: "S4",
    label: "工具超时",
    question: "我的出差申请 TR-042 批了吗？上海酒店每晚 650 元，超标吗？",
    summary: "单据查询重试一次仍超时，保留制度与差额。",
  },
  {
    id: "S5",
    label: "草稿不一致",
    question: "我的出差申请 TR-042 批了吗？上海酒店每晚 650 元，超标吗？",
    summary: "错误草稿会被拦截，员工只收到已核对的差额。",
  },
];

export function getScenarioCard(id: ScenarioId): ScenarioCard {
  const card = SCENARIO_CARDS.find((item) => item.id === id);
  if (!card) {
    throw new Error(`未知情景 ${id}`);
  }
  return card;
}
