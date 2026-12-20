export const RETRIEVAL_CANDIDATES = [
  {
    id: "sh-lodging",
    title: "上海住宿",
    snippet: "普通员工在上海住宿，标准上限为每人每晚 600 元。",
    clause: "§4.2",
    semanticRank: 2,
    keywordHit: true,
    rerank: 1,
    keep: true,
    dropReason: null,
    point: { x: 62, y: 38 },
  },
  {
    id: "sh-transport",
    title: "上海交通",
    snippet: "普通员工在上海出差，市内交通按实报销。",
    clause: "§5.1",
    semanticRank: 1,
    keywordHit: true,
    rerank: 3,
    keep: false,
    dropReason: "费用类别不是住宿",
    point: { x: 48, y: 30 },
  },
  {
    id: "bj-lodging",
    title: "北京住宿",
    snippet: "普通员工在北京住宿，标准上限为每人每晚 500 元。",
    clause: "§4.1",
    semanticRank: 3,
    keywordHit: false,
    rerank: 2,
    keep: false,
    dropReason: "城市不是上海",
    point: { x: 70, y: 58 },
  },
] as const;

export const QUERY_POINT = { x: 58, y: 42 };

export const GENERATION_TOKENS = [
  { text: "每晚", id: 1042 },
  { text: "600", id: 600 },
  { text: "元", id: 318 },
] as const;

export const GENERATION_VECTORS = [
  [0.12, -0.44, 0.81, 0.05],
  [0.33, 0.18, -0.27, 0.64],
  [-0.51, 0.22, 0.09, 0.4],
] as const;

export const ATTENTION_MASK = [
  [0.72, 0, 0],
  [0.41, 0.59, 0],
  [0.18, 0.35, 0.47],
] as const;

export const NEXT_TOKEN_ROUNDS = [
  {
    prefix: "超出",
    candidates: [
      { text: "50", p: 0.61 },
      { text: "60", p: 0.14 },
      { text: "其他", p: 0.25 },
    ],
    chosen: "50",
  },
  {
    prefix: "超出 50",
    candidates: [
      { text: "元", p: 0.74 },
      { text: "块", p: 0.08 },
      { text: "其他", p: 0.18 },
    ],
    chosen: "元",
  },
] as const;

export const OFFLINE_NOTES = [
  "导入《差旅管理办法》演示版 v3",
  "按条款切片并保留 §4.2",
  "附加本企业可读与当前有效",
  "编码片段向量",
  "建立向量与关键词双索引",
] as const;

export const POLICY_SENTENCE =
  "普通员工在上海住宿，标准上限为每人每晚 600 元。";
