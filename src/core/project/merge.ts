export interface MergeSample {
  price: number | null;
  limit: number | null;
  priceCity: string | null;
  limitCity: string | null;
  priceUnit: string | null;
  limitUnit: string | null;
}

export interface MergeResult {
  missing: boolean;
  comparable: boolean;
  equal: boolean;
  overLimit: boolean;
  delta: number | null;
  reason: string;
}

export function evaluateMerge(sample: MergeSample): MergeResult {
  if (sample.price === null || sample.limit === null) {
    return {
      missing: true,
      comparable: false,
      equal: false,
      overLimit: false,
      delta: null,
      reason: "缺值不当零，缺少报价或标准时不计算",
    };
  }
  if (
    !sample.priceCity ||
    !sample.limitCity ||
    sample.priceCity !== sample.limitCity ||
    !sample.priceUnit ||
    !sample.limitUnit ||
    sample.priceUnit !== sample.limitUnit
  ) {
    return {
      missing: false,
      comparable: false,
      equal: false,
      overLimit: false,
      delta: null,
      reason: "城市或计价单位不一致，不计算",
    };
  }
  const delta = sample.price - sample.limit;
  if (delta === 0) {
    return {
      missing: false,
      comparable: true,
      equal: true,
      overLimit: false,
      delta: 0,
      reason: "报价与标准相等，不标超标",
    };
  }
  return {
    missing: false,
    comparable: true,
    equal: false,
    overLimit: delta > 0,
    delta,
    reason: delta > 0 ? "按同一口径相减得到差额" : "未超出标准",
  };
}

export const MERGE_SAMPLES = {
  normal: {
    price: 650,
    limit: 600,
    priceCity: "上海",
    limitCity: "上海",
    priceUnit: "元/晚",
    limitUnit: "元/晚",
  },
  missingLimit: {
    price: 650,
    limit: null,
    priceCity: "上海",
    limitCity: "上海",
    priceUnit: "元/晚",
    limitUnit: "元/晚",
  },
  zeroLimit: {
    price: 650,
    limit: 0,
    priceCity: "上海",
    limitCity: "上海",
    priceUnit: "元/晚",
    limitUnit: "元/晚",
  },
  equal: {
    price: 600,
    limit: 600,
    priceCity: "上海",
    limitCity: "上海",
    priceUnit: "元/晚",
    limitUnit: "元/晚",
  },
  cityMismatch: {
    price: 650,
    limit: 500,
    priceCity: "上海",
    limitCity: "北京",
    priceUnit: "元/晚",
    limitUnit: "元/晚",
  },
  unitMismatch: {
    price: 650,
    limit: 600,
    priceCity: "上海",
    limitCity: "上海",
    priceUnit: "元/晚",
    limitUnit: "元/天",
  },
} as const satisfies Record<string, MergeSample>;
