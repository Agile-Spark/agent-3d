import type { Lane, OfflineStepId, OnlineStepId, StageId, StepId } from "../types/contract";

export interface ChainGroup {
  id: string;
  stage: StageId;
  lane: Lane;
  code: string;
  title: string;
  summary: string;
  firstStep: OnlineStepId;
  steps: readonly OnlineStepId[];
}

export interface NodeOp {
  label: string;
  fork?: readonly string[];
}

export interface RelatedLink {
  label: string;
  stepId: StepId;
}

export interface NodeSpec {
  id: StepId;
  groupId: string;
  title: string;
  ops: readonly NodeOp[];
  judge: string;
  related: readonly RelatedLink[];
}

export const CHAIN_GROUPS: readonly ChainGroup[] = [
  {
    id: "I",
    stage: 1,
    lane: "intake",
    code: "01",
    title: "接收问题",
    summary: "问题 ＋ 会话",
    firstStep: "I1",
    steps: ["I1", "I2", "I3"],
  },
  {
    id: "P",
    stage: 2,
    lane: "route",
    code: "02",
    title: "识别与路由",
    summary: "拆成两项任务",
    firstStep: "P1",
    steps: ["P1", "P2", "P3", "P4"],
  },
  {
    id: "T",
    stage: 3,
    lane: "tool",
    code: "03A",
    title: "查询单据",
    summary: "只读查本人申请",
    firstStep: "T1",
    steps: ["T1", "T2", "T3", "T4"],
  },
  {
    id: "R",
    stage: 3,
    lane: "retrieval",
    code: "03B",
    title: "检索制度",
    summary: "两路召回后选证",
    firstStep: "R1",
    steps: ["R1", "R2", "R3", "R4", "R5", "R6"],
  },
  {
    id: "M",
    stage: 4,
    lane: "merge",
    code: "04",
    title: "合并与计算",
    summary: "汇合后按规则计算",
    firstStep: "M1",
    steps: ["M1", "M2", "M3", "M4"],
  },
  {
    id: "G",
    stage: 5,
    lane: "generate",
    code: "05",
    title: "生成草稿",
    summary: "逐枚生成文字",
    firstStep: "G1",
    steps: ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"],
  },
  {
    id: "V",
    stage: 6,
    lane: "deliver",
    code: "06",
    title: "核验与回复",
    summary: "核对三处断言",
    firstStep: "V1",
    steps: ["V1", "V2", "V3"],
  },
];

export const OFFLINE_GROUP = {
  id: "K",
  code: "＋",
  title: "离线建库",
  summary: "提问前已完成",
  steps: ["K1", "K2", "K3", "K4", "K5"] as const satisfies readonly OfflineStepId[],
};

export const LANE_STEPS: Record<string, readonly StepId[]> = {
  I: ["I1", "I2", "I3"],
  P: ["P1", "P2", "P3", "P4"],
  T: ["T1", "T2", "T3", "T4"],
  R: ["R1", "R2", "R3", "R4", "R5", "R6"],
  M: ["M1", "M2", "M3", "M4"],
  G: ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"],
  V: ["V1", "V2", "V3"],
  K: ["K1", "K2", "K3", "K4", "K5"],
};

export const CANONICAL_NEXT: Record<OnlineStepId, readonly OnlineStepId[]> = {
  I1: ["I2"],
  I2: ["I3"],
  I3: ["P1"],
  P1: ["P2"],
  P2: ["P3"],
  P3: ["P4"],
  P4: ["T1", "R1"],
  T1: ["T2"],
  T2: ["T3", "M1"],
  T3: ["T4", "T3", "M1"],
  T4: ["M1"],
  R1: ["R2"],
  R2: ["R3"],
  R3: ["R4"],
  R4: ["R5"],
  R5: ["R6"],
  R6: ["R1", "M1"],
  M1: ["M2", "M4", "V2"],
  M2: ["M3"],
  M3: ["M4"],
  M4: ["G1"],
  G1: ["G2"],
  G2: ["G3"],
  G3: ["G4"],
  G4: ["G5"],
  G5: ["G6"],
  G6: ["G7"],
  G7: ["G8"],
  G8: ["V1"],
  V1: ["V2"],
  V2: ["V3"],
  V3: [],
};

export const CANONICAL_PREV: Record<OnlineStepId, readonly OnlineStepId[]> = {
  I1: [],
  I2: ["I1"],
  I3: ["I2"],
  P1: ["I3"],
  P2: ["P1"],
  P3: ["P2"],
  P4: ["P3"],
  T1: ["P4"],
  T2: ["T1"],
  T3: ["T2"],
  T4: ["T3"],
  R1: ["P4", "R6"],
  R2: ["R1"],
  R3: ["R2"],
  R4: ["R3"],
  R5: ["R4"],
  R6: ["R5"],
  M1: ["T4", "T3", "T2", "R6"],
  M2: ["M1"],
  M3: ["M2"],
  M4: ["M3", "M1"],
  G1: ["M4"],
  G2: ["G1"],
  G3: ["G2"],
  G4: ["G3"],
  G5: ["G4"],
  G6: ["G5"],
  G7: ["G6"],
  G8: ["G7"],
  V1: ["G8"],
  V2: ["V1", "M1"],
  V3: ["V2"],
};

export const NODE_SPECS: Record<StepId, NodeSpec> = {
  I1: {
    id: "I1",
    groupId: "I",
    title: "发送问题",
    ops: [{ label: "建立运行" }, { label: "绑定本轮请求" }],
    judge: "每次重播产生新的运行编号。旧运行中的消息不跟随新请求。",
    related: [{ label: "关联记录", stepId: "V3" }],
  },
  I2: {
    id: "I2",
    groupId: "I",
    title: "校验文本",
    ops: [{ label: "去首尾空白" }, { label: "检查长度 > 0" }],
    judge: "空白输入会在此停止，不送入识别与路由。原文仍由 U 保留。",
    related: [],
  },
  I3: {
    id: "I3",
    groupId: "I",
    title: "读取会话",
    ops: [
      { label: "读取身份", fork: ["读取企业和员工类别", "取得单据和制度范围"] },
      { label: "绑定到请求" },
    ],
    judge: "身份来自会话，不从提问推断。这里得到的是可读范围，不代表对某张单据已授权。",
    related: [{ label: "单据授权", stepId: "T2" }],
  },
  P1: {
    id: "P1",
    groupId: "P",
    title: "识别意图",
    ops: [
      { label: "定位两个问句" },
      { label: "拆出任务", fork: ["批了吗 → 查审批", "超标吗 → 比标准"] },
    ],
    judge: "先拆任务再提取参数。只问审批时不创建标准比较任务。",
    related: [{ label: "查看原句", stepId: "I1" }],
  },
  P2: {
    id: "P2",
    groupId: "P",
    title: "提取条件",
    ops: [
      { label: "分流参数", fork: ["审批 → 单号", "住宿 → 城市、人群"] },
      { label: "报价单独留给计算" },
    ],
    judge: "检索需要地点、人群、类别和计价周期。报价只用于后续同口径比较。",
    related: [
      { label: "查询构建", stepId: "R1" },
      { label: "报价去向", stepId: "M3" },
    ],
  },
  P3: {
    id: "P3",
    groupId: "P",
    title: "检查前提",
    ops: [{ label: "检查必要参数" }, { label: "核对功能范围" }, { label: "缺项则追问" }],
    judge: "缺单号时停在这里等待补充。功能可用不代表有权查看指定单据，具体归属由 T2 判断。",
    related: [{ label: "资源授权", stepId: "T2" }],
  },
  P4: {
    id: "P4",
    groupId: "P",
    title: "选择路径",
    ops: [
      { label: "按任务选路", fork: ["需要审批？ → 工具", "需要比较？ → 检索"] },
      { label: "各写独立结果" },
    ],
    judge: "检索条件不依赖审批结果。只选择一条支路时，汇合口不会等待未选择的一路。",
    related: [{ label: "汇合条件", stepId: "M1" }],
  },
  T1: {
    id: "T1",
    groupId: "T",
    title: "选择工具",
    ops: [{ label: "匹配查出差申请" }, { label: "仅绑定只读动作" }, { label: "填入单号" }],
    judge: "匹配依据是任务类型，不允许出现创建、修改等写操作。此时还没有读取记录。",
    related: [],
  },
  T2: {
    id: "T2",
    groupId: "T",
    title: "资源授权",
    ops: [{ label: "检查企业边界" }, { label: "核对本人范围" }, { label: "授权门放行或拒绝" }],
    judge: "拒绝时直接汇合，不调用查询，不重试，也不确认他人的申请是否存在。",
    related: [{ label: "读取会话", stepId: "I3" }],
  },
  T3: {
    id: "T3",
    groupId: "T",
    title: "查询记录",
    ops: [{ label: "发送单号" }, { label: "模拟差旅系统" }, { label: "接收返回或超时" }],
    judge: "区分请求与响应。若超时，仅本节点自环重试一次；再次超时则没有可用的审批状态。",
    related: [],
  },
  T4: {
    id: "T4",
    groupId: "T",
    title: "整理字段",
    ops: [{ label: "核对响应单号" }, { label: "保留必要字段" }, { label: "标记来源" }],
    judge: "这不能证明酒店支出已获批。此时检索可能仍在进行，不能提前发出完整答复。",
    related: [{ label: "同时在做什么", stepId: "R4" }],
  },
  R1: {
    id: "R1",
    groupId: "R",
    title: "构建查询",
    ops: [{ label: "保留适用条件" }, { label: "移除单号与报价" }, { label: "补充检索目标" }],
    judge: "过滤单号可以避免业务标识干扰制度匹配；用户报价不是标准答案。",
    related: [{ label: "条件来源", stepId: "P2" }],
  },
  R2: {
    id: "R2",
    groupId: "R",
    title: "限定范围",
    ops: [{ label: "企业相符" }, { label: "具备读取权限" }, { label: "生效期覆盖业务日期" }],
    judge: "范围取交集。重查只允许改写查询词，不能绕过权限或生效日期。",
    related: [{ label: "离线标注", stepId: "K3" }],
  },
  R3: {
    id: "R3",
    groupId: "R",
    title: "查询向量",
    ops: [{ label: "切成 Token" }, { label: "编码各位置" }, { label: "池化为一个向量" }],
    judge: "这是检索表示。生成侧 G2 则保留每个位置的向量，二者不是同一次编码。",
    related: [
      { label: "对照生成向量", stepId: "G2" },
      { label: "片段向量", stepId: "K4" },
    ],
  },
  R4: {
    id: "R4",
    groupId: "R",
    title: "双路召回",
    ops: [
      { label: "两路查找", fork: ["向量索引 → 语义近邻", "关键词索引 → 字面命中"] },
      { label: "各自保留片段标识" },
    ],
    judge: "投影点距不是最终名次。两路共享同一授权范围。",
    related: [
      { label: "知识从哪里来？", stepId: "K1" },
      { label: "查看双索引", stepId: "K5" },
      { label: "并行单据", stepId: "T4" },
    ],
  },
  R5: {
    id: "R5",
    groupId: "R",
    title: "合并去重",
    ops: [{ label: "按片段标识分组" }, { label: "合并命中通道" }, { label: "保留每个唯一片段" }],
    judge: "同一片段被两路找到只保留一份，来源通道都保留。去重不是选证。",
    related: [],
  },
  R6: {
    id: "R6",
    groupId: "R",
    title: "重排选证",
    ops: [{ label: "城市相符？" }, { label: "类别和人群相符？" }, { label: "保留适用原句" }],
    judge: "只把适用条款及出处传给下游。无适用项时记录证据不足，并可改写查询重试一次。",
    related: [{ label: "用于差额", stepId: "M3" }],
  },
  M1: {
    id: "M1",
    groupId: "M",
    title: "等待汇合",
    ops: [
      { label: "等待已选分支", fork: ["工具轨终态", "检索轨终态"] },
      { label: "全部结束才放行" },
    ],
    judge: "汇合只等已选分支，失败也算终态但不产生成功事实。先到的一路停在汇合口。",
    related: [{ label: "分支依据", stepId: "P4" }],
  },
  M2: {
    id: "M2",
    groupId: "M",
    title: "核对口径",
    ops: [{ label: "城市与人群" }, { label: "一人一晚" }, { label: "人民币单位" }],
    judge: "任一适用条件不一致，或缺少制度上限，就不执行减法。缺值不等于零。",
    related: [{ label: "适用条款", stepId: "R6" }],
  },
  M3: {
    id: "M3",
    groupId: "M",
    title: "计算差额",
    ops: [
      { label: "复制来源", fork: ["U · 报价", "B · 上限"] },
      { label: "按规则相减" },
      { label: "正数则超出" },
    ],
    judge: "差值为零时不超标。模型只引用计算结果，不替代运算，也不推断能否报销。",
    related: [
      { label: "原始报价", stepId: "I1" },
      { label: "制度原句", stepId: "R6" },
    ],
  },
  M4: {
    id: "M4",
    groupId: "M",
    title: "组装上下文",
    ops: [{ label: "附加回答约束" }, { label: "绑定事实与来源" }, { label: "标明缺失项" }],
    judge: "只传递回答所需的授权材料。缺少证据时要明确指出，不能把无关条款当作依据。",
    related: [
      { label: "审批记录", stepId: "T4" },
      { label: "制度原句", stepId: "R6" },
    ],
  },
  G1: {
    id: "G1",
    groupId: "G",
    title: "分词编码",
    ops: [{ label: "切分文本" }, { label: "得到 Token" }, { label: "映射词表 ID" }],
    judge: "Token 不等于单个汉字。这里聚焦一个片段，完整上下文并没有被删成三个词。",
    related: [],
  },
  G2: {
    id: "G2",
    groupId: "G",
    title: "词向量",
    ops: [
      { label: "按 ID 查嵌入表" },
      { label: "逐位置成列", fork: ["位置 1 向量", "位置 2 向量", "位置 3 向量"] },
    ],
    judge: "检索侧 R3 使用一个聚合向量找文档；这里保留多列用于上下文计算。",
    related: [{ label: "对照检索向量", stepId: "R3" }],
  },
  G3: {
    id: "G3",
    groupId: "G",
    title: "投影 QKV",
    ops: [
      { label: "归一化" },
      { label: "三组投影", fork: ["Q = X′ Wq", "K = X′ Wk", "V = X′ Wv"] },
    ],
    judge: "这里的 Q 是注意力的查询表示，不是传给知识库的检索请求。",
    related: [],
  },
  G4: {
    id: "G4",
    groupId: "G",
    title: "因果注意力",
    ops: [{ label: "QKᵀ ÷ √d" }, { label: "遮住未来列" }, { label: "Softmax" }, { label: "加权汇总 V" }],
    judge: "矩阵按行看。先遮住未来，再对可见位置归一化。权重只为演示计算，不是事实证据。",
    related: [],
  },
  G5: {
    id: "G5",
    groupId: "G",
    title: "层内计算",
    ops: [{ label: "多头合并与投影" }, { label: "加回 X 得 Y" }, { label: "归一化与前馈" }, { label: "加回 Y" }],
    judge: "展开一个示例层，其他层折叠为重复堆叠。不在每层直接输出文字，也不虚构总层数。",
    related: [],
  },
  G6: {
    id: "G6",
    groupId: "G",
    title: "预测候选",
    ops: [{ label: "最终归一化" }, { label: "投影到词表" }, { label: "分数转概率" }],
    judge: "概率表示在当前前缀下预测某个 Token 的倾向，不是对最终答案正确率的评分。",
    related: [],
  },
  G7: {
    id: "G7",
    groupId: "G",
    title: "选取回填",
    ops: [{ label: "本轮选出一枚" }, { label: "追加到前缀" }, { label: "再预测下一枚" }],
    judge: "已有前缀不计为新增。两轮各写入一枚。复用历史 K 和 V，只为新位置续算。",
    related: [{ label: "回看预测", stepId: "G6" }],
  },
  G8: {
    id: "G8",
    groupId: "G",
    title: "停止还原",
    ops: [{ label: "检查停止条件" }, { label: "解码为文本" }, { label: "标注完整性" }],
    judge: "遇到结束标记可以正常结束；因长度上限停止的草稿须标明不完整，不能按成功交付。",
    related: [],
  },
  V1: {
    id: "V1",
    groupId: "V",
    title: "核验字段",
    ops: [
      { label: "逐项连回来源", fork: ["单号与状态 ↔ A", "条款与单位 ↔ B", "每晚差额 ↔ C"] },
      { label: "逐项一致才放行" },
    ],
    judge: "任一字段不一致，丢弃草稿并以已核对事实填充模板。这里只核验预设字段。",
    related: [
      { label: "查 A", stepId: "T4" },
      { label: "查 B", stepId: "R6" },
      { label: "查 C", stepId: "M3" },
    ],
  },
  V2: {
    id: "V2",
    groupId: "V",
    title: "分句交付",
    ops: [{ label: "按句提交" }, { label: "句子出现后开放断言" }, { label: "不直出草稿" }],
    judge: "一条断言只在它所在句子交付后可查证。句子不是未经审核的逐 Token 输出。",
    related: [],
  },
  V3: {
    id: "V3",
    groupId: "V",
    title: "追溯来源",
    ops: [
      { label: "选择断言", fork: ["审批状态 → 记录", "住宿标准 → 条款", "差额 → 算式"] },
      { label: "沿来源反查" },
    ],
    judge: "这是反向读取已存在的来源关系，不触发新的业务执行。",
    related: [
      { label: "审批来源", stepId: "T4" },
      { label: "标准来源", stepId: "R6" },
      { label: "差额来源", stepId: "M3" },
    ],
  },
  K1: {
    id: "K1",
    groupId: "K",
    title: "导入版本",
    ops: [{ label: "读取版本" }, { label: "登记文档来源" }],
    judge: "离线准备不是在线执行中的一次新调用。这是提问前已完成的准备。",
    related: [],
  },
  K2: {
    id: "K2",
    groupId: "K",
    title: "条款切片",
    ops: [{ label: "按条款边界拆分" }, { label: "分配片段标识" }, { label: "关联章节" }],
    judge: "每个片段都要能定位原始条款，否则无法反向追溯。",
    related: [],
  },
  K3: {
    id: "K3",
    groupId: "K",
    title: "标注范围",
    ops: [{ label: "附企业标识" }, { label: "绑定访问范围" }, { label: "附生效日期" }],
    judge: "权限过滤与语义相似度是不同判断。高度相似但不可读的内容仍然不能召回。",
    related: [{ label: "在线过滤", stepId: "R2" }],
  },
  K4: {
    id: "K4",
    groupId: "K",
    title: "向量编码",
    ops: [{ label: "片段文本编码" }, { label: "聚合为向量" }, { label: "绑定片段标识" }],
    judge: "向量用于语义查找，不能用投影坐标替代原始条款。",
    related: [{ label: "查询侧", stepId: "R3" }],
  },
  K5: {
    id: "K5",
    groupId: "K",
    title: "建双索引",
    ops: [
      { label: "两种入口", fork: ["向量 → 语义索引", "文字 → 关键词索引"] },
      { label: "共享片段标识" },
    ],
    judge: "索引在提问前建好。在线查询不重复导入制度，也不重新建立索引。",
    related: [{ label: "返回召回", stepId: "R4" }],
  },
};

export const QUERY_TOKENS = ["普通员工", "上海", "住宿", "每晚", "上限"] as const;
export const QUERY_VECTOR = [0.21, -0.08, 0.55, 0.33] as const;
export const DECODE_PREFIX_AMOUNT = "超出";
export const DECODE_PREFIX_STATUS = "已通过";

export function groupOf(stepId: StepId): string {
  return NODE_SPECS[stepId].groupId;
}

export function isOnlineStep(stepId: string): stepId is OnlineStepId {
  return stepId in CANONICAL_NEXT;
}

export function isOfflineStep(stepId: string): stepId is OfflineStepId {
  return stepId === "K1" || stepId === "K2" || stepId === "K3" || stepId === "K4" || stepId === "K5";
}
