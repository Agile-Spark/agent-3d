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
  /** 技术实现：本步在 core/plan、core/project、player 与 ui 中实际发生的动作。 */
  tech: readonly string[];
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
    tech: [
      "player/reducer 处理 send 命令：新建 runId、把状态切到 playing 并把 playheadMs 归零；旧 runId 的帧回调随之失效。",
      "core/plan 的 buildPlan 在 0ms 排入第一个 Visit I1#1（时长取 STEPS.I1.durationMs），并向 Plan.events 写入一条 user_message 事件，原文只留在这一份事件表里。",
      "player/frame 的 assembleFrame 由 PlayerState 组装 Frame，ui/ 只读 Frame 并派发命令，不另存一份流程状态。",
    ],
    related: [{ label: "关联记录", stepId: "V3" }],
  },
  I2: {
    id: "I2",
    groupId: "I",
    title: "校验文本",
    ops: [{ label: "去首尾空白" }, { label: "检查长度 > 0" }],
    judge: "空白输入会在此停止，不送入识别与路由。原文仍由 U 保留。",
    tech: [
      "buildPlan 把 I2 紧接在 I1 终点排程，生成第二个 Visit；顺序和时长来自 content/steps 的 StepDef，界面不硬编码时间。",
      "演示输入是情景卡里的固定问题，不接真实输入校验；本步只以固定时长的实例推进，原文仍由 I1 的 user_message 事件保留。",
      "core/project 的 project(plan, playheadMs) 在位置落入本步区间时把实例标为 active，不提交事实。",
    ],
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
    tech: [
      "会话身份来自 content/public 的常量 SESSION_PUBLIC（企业、员工类别、可读范围），由 Frame.session 直接提供，不从问题文本解析。",
      "本步不向 Plan.events 写事件，也不产生 Fact；“写入 S”是流程叙事，投影侧只读会话常量。",
      "ui/ 的详情与镜头从 Frame.session 取值，不请求账号或后端接口。",
    ],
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
    tech: [
      "buildPlan 顺序排入 P1#1，本步没有独立事件；意图拆分是预设情景，不做真实自然语言解析或模型调用。",
      "详情面板读取 content/chain 的 NodeSpec（title、ops、judge）与 Frame，不自行推断任务。",
      "player/ 只按 stepStops 推进位置，步骤内部不设第二套计时器。",
    ],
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
    tech: [
      "单号、城市、报价取自情景夹具 content/fixtures 的 ScenarioFixture（applicationId、city、price），frame.price 由此读取。",
      "人群与可读范围来自 SESSION_PUBLIC；这些参数不写入 Fact，只在详情和镜头里展示。",
      "演示不解析自然语言参数，唯一的量化事实留到后续步骤按事件提交。",
    ],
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
    tech: [
      "buildPlan 在 S1 拆出 P3#1（outcome 需补充）与 P3#2（attempt=2），并在 P3#1 终点写 assistant_prompt 事件，计划截断在 waitPoint.atMs。",
      "player/reducer 在 waitPoint 处进入 waiting，播放、单步与点节点都不能越过；supplement 命令写入 confirmed.supplementedApplicationId 后重建计划。",
      "waitPoint 的 atMs 与 reason 在补充前后保持不变；退到该点之前会撤销补充并清空后续消息。",
    ],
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
    tech: [
      "buildPlan 按夹具选择轨道：S2 只排 T1，S1 只排工具链，其余情景同时排工具轨与检索轨，两条轨道从同一终点起算。",
      "M1 的 startMs 取 Math.max(toolEnd, retrievalEnd)；未选分支不产生 Visit，graphNodes 据 Visit 有无标为 skipped。",
      "分支判断写在计划构造里，core/project 只重放事件，不重新选路。",
    ],
    related: [{ label: "汇合条件", stepId: "M1" }],
  },
  T1: {
    id: "T1",
    groupId: "T",
    title: "选择工具",
    ops: [{ label: "匹配查出差申请" }, { label: "仅绑定只读动作" }, { label: "填入单号" }],
    judge: "匹配依据是任务类型，不允许出现创建、修改等写操作。此时还没有读取记录。",
    tech: [
      "buildPlan 在工具轨顺序排入 T1#1，本步没有事件，表示工具已选定但请求尚未发出。",
      "演示没有真实工具注册表：工具名与参数来自 content/steps 的 StepDef，参数值来自情景夹具。",
      "点击节点只改 focusVisitKey 与播放位置，不触发调用。",
    ],
    related: [],
  },
  T2: {
    id: "T2",
    groupId: "T",
    title: "资源授权",
    ops: [{ label: "检查企业边界" }, { label: "核对本人范围" }, { label: "授权门放行或拒绝" }],
    judge: "拒绝时直接汇合，不调用查询，不重试，也不确认他人的申请是否存在。",
    tech: [
      "S2 夹具 unauthorized=true 时，buildPlan 给 T2 写 outcome 拒绝并 push 一条 note 事件，随后直接排 M1，不排 T3、T4。",
      "授权是计划里的预设分支，不是运行时鉴权；core/project 只重放事件，不重新判断权限。",
      "被拒绝的实例在 Frame.graphNodes 里是 failed，详情只解释原因，不产生事实。",
    ],
    related: [{ label: "读取会话", stepId: "I3" }],
  },
  T3: {
    id: "T3",
    groupId: "T",
    title: "查询记录",
    ops: [{ label: "发送单号" }, { label: "模拟差旅系统" }, { label: "接收返回或超时" }],
    judge: "区分请求与响应。若超时，仅本节点自环重试一次；再次超时则没有可用的审批状态。",
    tech: [
      "S4 夹具 toolTimeout=true 时，buildPlan 连续排 T3#1、T3#2（attempt 1/2），第二次结束时写 note 事件；其他情景只排一次。",
      "模拟工具的返回与超时都由夹具决定，没有网络请求；结果以 Visit.outcome 表达，不产生 A 事实。",
      "自环重试不新增步骤定义，只追加一个同 stepId、attempt 加一的 Visit。",
    ],
    related: [],
  },
  T4: {
    id: "T4",
    groupId: "T",
    title: "整理字段",
    ops: [{ label: "核对响应单号" }, { label: "保留必要字段" }, { label: "标记来源" }],
    judge: "这不能证明酒店支出已获批。此时检索可能仍在进行，不能提前发出完整答复。",
    tech: [
      "T4 终点由 buildPlan 的 commitA 提交 A.status 与 A.applicationId 两条 fact 事件，带 source 与 parents 字段。",
      "core/project 只重放 atMs <= playheadMs 的事件；同 id 事实后到会替换，Frame.facts 是唯一可见来源。",
      "ui/ 的输入信息、输出结果与技术说明都读 Frame，不读计划底稿。",
    ],
    related: [{ label: "同时在做什么", stepId: "R4" }],
  },
  R1: {
    id: "R1",
    groupId: "R",
    title: "构建查询",
    ops: [{ label: "保留适用条件" }, { label: "移除单号与报价" }, { label: "补充检索目标" }],
    judge: "过滤单号可以避免业务标识干扰制度匹配；用户报价不是标准答案。",
    tech: [
      "检索轨由 buildPlan 的 retrieve(startMs, attempt) 排程；首次与 S3 的一轮重试各生成一个 Visit，重试时 attempt 加一。",
      "查询词常量在 content/chain（QUERY_TOKENS、QUERY_VECTOR），本步不写事件；重试只改查询词，范围仍由 R2 判定。",
      "节点定位沿实际执行边选 Visit，不用播放停点的前后项代替。",
    ],
    related: [{ label: "条件来源", stepId: "P2" }],
  },
  R2: {
    id: "R2",
    groupId: "R",
    title: "限定范围",
    ops: [{ label: "企业相符" }, { label: "具备读取权限" }, { label: "生效期覆盖业务日期" }],
    judge: "范围取交集。重查只允许改写查询词，不能绕过权限或生效日期。",
    tech: [
      "范围过滤在演示里由夹具（企业、可读范围、生效期）表达，本步只排 Visit，不写事件。",
      "retrieve() 重试时只递增 attempt，不改夹具字段，因此两轮检索的授权范围一致。",
      "不可读的条款不会进入候选集；语义相似度不能替代权限过滤。",
    ],
    related: [{ label: "离线标注", stepId: "K3" }],
  },
  R3: {
    id: "R3",
    groupId: "R",
    title: "查询向量",
    ops: [{ label: "切成 Token" }, { label: "编码各位置" }, { label: "池化为一个向量" }],
    judge: "这是检索表示。生成侧 G2 则保留每个位置的向量，二者不是同一次编码。",
    tech: [
      "查询向量是 content/chain 的常量 QUERY_VECTOR，镜头按 localProgress 渲染分词与池化，不调用嵌入模型。",
      "候选素材是 content/scenes 的 RETRIEVAL_CANDIDATES，含 semanticRank、keywordHit、rerank、dropReason 字段。",
      "本步不写 Fact，向量只服务召回镜头。",
    ],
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
    tech: [
      "R4 开始后 frame.retrievalIds 由 RETRIEVAL_CANDIDATES 过滤生成，投影点坐标是固定素材，不逐帧随机。",
      "两条通道共用同一授权范围，各自保留片段标识；本步不提交 Fact。",
      "镜头用 progress 画点图，但距离不参与名次，名次字段在 R6 的 rerank 里。",
    ],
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
    tech: [
      "去重口径是片段标识：同一 id 被两路命中时只保留一份，来源通道保留在候选字段里。",
      "去重结果只用于展示与 R6 选证，不新增事件，也不写入 Fact。",
      "NodeInterior 的 RetrievalBoard 按 stepId 分支渲染 R4、R5、R6 三种画面。",
    ],
    related: [],
  },
  R6: {
    id: "R6",
    groupId: "R",
    title: "重排选证",
    ops: [{ label: "城市相符？" }, { label: "类别和人群相符？" }, { label: "保留适用原句" }],
    judge: "只把适用条款及出处传给下游。无适用项时记录证据不足，并可改写查询重试一次。",
    tech: [
      "S3 夹具 lodgingClauseAvailable=false 时，buildPlan 给 R6#1 写 outcome 证据不足，再从 R1 以 attempt=2 排一轮，只重试一次。",
      "命中时终点提交 B.limit 与 B.clause 两条 fact 事件；证据不足时一条都不提交，M2 因此拿不到上限。",
      "选证只保留适用原句与出处，投影不把条款全文复制到多处。",
    ],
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
    tech: [
      "buildPlan 用 Math.max(toolEnd, retrievalEnd) 计算 M1 起点；失败分支也算终态，但只有成功分支提交过事实。",
      "汇合不给失败结果补造事实，core/project 只按事件表重放。",
      "详情里的分支状态读 Frame.graphNodes 的 lane 与 status，不另外计算。",
    ],
    related: [{ label: "分支依据", stepId: "P4" }],
  },
  M2: {
    id: "M2",
    groupId: "M",
    title: "核对口径",
    ops: [{ label: "城市与人群" }, { label: "一人一晚" }, { label: "人民币单位" }],
    judge: "任一适用条件不一致，或缺少制度上限，就不执行减法。缺值不等于零。",
    tech: [
      "口径比较由纯函数 evaluateMerge(sample) 承担：缺值返回 missing，城市或计价单位不一致返回 comparable=false，相等时不标超标。",
      "镜头用常量 MERGE_SAMPLES 做对照；本步只排 Visit，不写事实。",
      "C 事实由 M3 的 commitC 提交，parents 指向 U.price 与 B.limit。",
    ],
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
    tech: [
      "M3 终点由 commitC 提交 C.delta 与 C.formula 两条 fact 事件，source 标为规则计算，parents 指向 U.price 与 B.limit。",
      "减法只发生在计划数据里；Frame 与文案只引用 C 的值，不重算、不改写。",
      "缺值或口径不一致时计划不排 M3，因此不会出现 C 事实。",
    ],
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
    tech: [
      "M4 只排 Visit，不写事件；回答所需事实由 Projection.facts 提供，缺失项由工具轨与检索轨的 outcome 表达。",
      "生成步骤的草稿字段 source 指向 A、B、C；指向“草稿”或未提交来源的字段会被 verifyDraft 判为不通过。",
      "上下文里不包含未授权记录，S2 因此只有拒绝模板。",
    ],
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
    tech: [
      "生成镜头用 content/scenes 的 GENERATION_TOKENS（文本加词表 ID）作固定素材；有 B 事实时三条，只有 A 事实时改用审批相关的两条。",
      "本步不写 token 事件，Projection.generatedTokens 只由 G7 的 token 事件追加。",
      "ui/ 的 token 与 ID 切换是本地交互状态，不进入主时间轴。",
    ],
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
    tech: [
      "每个位置的向量取常量 GENERATION_VECTORS，按 token 下标成列；与 R3 的单条池化向量不是同一份数据。",
      "向量只用于镜头示意，不参与事实计算，也不写入 Plan.events。",
      "检索侧 R3 与生成侧 G2 在镜头与详情里可对照查看。",
    ],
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
    tech: [
      "Q、K、V 的投影过程由 NodeInterior 用常量向量与 localProgress 分步渲染，不引入矩阵库或模型推理。",
      "本步无事件、无事实写入，权重与数值都属教学示意。",
      "原理查看用独立的 localStepIndex，不启动第二个计时器。",
    ],
    related: [],
  },
  G4: {
    id: "G4",
    groupId: "G",
    title: "因果注意力",
    ops: [{ label: "QKᵀ ÷ √d" }, { label: "遮住未来列" }, { label: "Softmax" }, { label: "加权汇总 V" }],
    judge: "矩阵按行看。先遮住未来，再对可见位置归一化。权重只为演示计算，不是事实证据。",
    tech: [
      "遮罩矩阵是常量 ATTENTION_MASK，上三角为 0；镜头按 localStepIndex 依次展示缩放打分、遮罩、Softmax 与加权汇总。",
      "注意力权重不进入 Frame.facts，也不作为断言来源。",
      "关闭原理后回到原播放位置，原状态保持不变。",
    ],
    related: [],
  },
  G5: {
    id: "G5",
    groupId: "G",
    title: "层内计算",
    ops: [{ label: "多头合并与投影" }, { label: "加回 X 得 Y" }, { label: "归一化与前馈" }, { label: "加回 Y" }],
    judge: "展开一个示例层，其他层折叠为重复堆叠。不在每层直接输出文字，也不虚构总层数。",
    tech: [
      "示例层在 NodeInterior 展开为多头合并、残差相加、归一化与前馈四段，其他层折叠为重复堆叠的说明。",
      "演示不实现真实层循环，也不虚构总层数。",
      "本步只排 Visit，时长来自 StepDef。",
    ],
    related: [],
  },
  G6: {
    id: "G6",
    groupId: "G",
    title: "预测候选",
    ops: [{ label: "最终归一化" }, { label: "投影到词表" }, { label: "分数转概率" }],
    judge: "概率表示在当前前缀下预测某个 Token 的倾向，不是对最终答案正确率的评分。",
    tech: [
      "候选概率来自 content/scenes 的 NEXT_TOKEN_ROUNDS（prefix、candidates、chosen），按已追加 Token 的轮次取值。",
      "前缀不足时镜头只展示当前可用候选；本步不提交 token。",
      "概率是教学示意，不表示答案正确率。",
    ],
    related: [],
  },
  G7: {
    id: "G7",
    groupId: "G",
    title: "选取回填",
    ops: [{ label: "本轮选出一枚" }, { label: "追加到前缀" }, { label: "再预测下一枚" }],
    judge: "已有前缀不计为新增。两轮各写入一枚。复用历史 K 和 V，只为新位置续算。",
    tech: [
      "G7 起点后第 2 秒与第 4 秒各 push 一条 token 事件（round 1/2），core/project 追加到 generatedTokens。",
      "已追加的前缀不计为新增，每轮只选一枚；页面停顿时不产生新事件。",
      "历史 K、V 复用是镜头里的静态说明，演示没有实现真实缓存结构。",
    ],
    related: [{ label: "回看预测", stepId: "G6" }],
  },
  G8: {
    id: "G8",
    groupId: "G",
    title: "停止还原",
    ops: [{ label: "检查停止条件" }, { label: "解码为文本" }, { label: "标注完整性" }],
    judge: "遇到结束标记可以正常结束；因长度上限停止的草稿须标明不完整，不能按成功交付。",
    tech: [
      "G8 终点 push 一条 draft 事件，携带 complete 与 fields（name、value、source）；S5 夹具 badDraft 让差额字段的来源为“草稿”。",
      "草稿只写入 Projection.draft，不进入 Frame.messages、facts 或 claims；员工消息只由 deliver_sentence 事件产生。",
      "complete=false 的草稿会被 V1 判为不完整，不能按成功交付。",
    ],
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
    tech: [
      "verifyDraft(draft, facts) 是纯函数：逐字段检查来源是否存在、字段值是否包含事实值、单位是否一致；草稿自引或未授权来源直接判不通过。",
      "通过时 push verify_pass 事件；S5 在 V1 起点后第 2 秒 push verify_block 事件，写入 teachingCompare 并把草稿标为 blocked。",
      "错误值只存在于 teachingCompare，不进入 messages、claims 与 facts。",
    ],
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
    tech: [
      "交付用 deliver_sentence 事件按句 push；每句由 text 与 claim 片段组成，claimId 指向事实与执行实例。",
      "core/project 收到一句就替换同 id 消息并重新排序，Frame.messages 只含已交付句子。",
      "V2 不直接输出草稿，S5 改用已核对事实的安全模板。",
    ],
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
    tech: [
      "claim 事件记录 claimId、factId、visitKeys 与 target；证据面板据此反查事实与来源，不触发新的执行。",
      "选择断言只改 evidenceClaimId 并冻结主位置，关闭后由 player/reducer 回到原位置。",
      "没有交付就没有 claim，S2 只有拒绝模板。",
    ],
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
    tech: [
      "离线旁路只出现在详情与镜头里，不进 buildPlan 的 visits 与 events；点击 K 节点不改 playheadMs。",
      "文档版本与来源是 content 里的静态说明（虚构制度、演示版），没有真实文件导入或存储。",
      "离线步号保存在 PlayerState.selectedOfflineStepId。",
    ],
    related: [],
  },
  K2: {
    id: "K2",
    groupId: "K",
    title: "条款切片",
    ops: [{ label: "按条款边界拆分" }, { label: "分配片段标识" }, { label: "关联章节" }],
    judge: "每个片段都要能定位原始条款，否则无法反向追溯。",
    tech: [
      "切片与片段标识由 content 的步骤说明和镜头给出，结果不写入 Projection。",
      "离线序列只读 OFFLINE_STEP_IDS 与 STEPS，按 selectedOfflineStepId 归类。",
      "补数不影响在线主时间轴与停点。",
    ],
    related: [],
  },
  K3: {
    id: "K3",
    groupId: "K",
    title: "标注范围",
    ops: [{ label: "附企业标识" }, { label: "绑定访问范围" }, { label: "附生效日期" }],
    judge: "权限过滤与语义相似度是不同判断。高度相似但不可读的内容仍然不能召回。",
    tech: [
      "权限与生效范围是检索过滤的叙事说明；content/chain 里 R2 的 ops 与 judge 写对应的在线过滤条件。",
      "离线数据是常量素材，离线步骤没有事件，也没有 Fact 来源。",
      "相似度高但不可读的内容仍不会进入候选集。",
    ],
    related: [{ label: "在线过滤", stepId: "R2" }],
  },
  K4: {
    id: "K4",
    groupId: "K",
    title: "向量编码",
    ops: [{ label: "片段文本编码" }, { label: "聚合为向量" }, { label: "绑定片段标识" }],
    judge: "向量用于语义查找，不能用投影坐标替代原始条款。",
    tech: [
      "片段向量是 content/scenes 里的固定素材，与 RETRIEVAL_CANDIDATES 的语义排序字段配套，不调用嵌入模型。",
      "向量只用于 R4 的召回镜头，选证仍以原始条款为依据。",
      "本步不写事件，也不改变在线事实。",
    ],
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
    tech: [
      "两类索引对应 R4 的两条通道：语义近邻与关键词命中；索引字段取自 content/scenes 的常量候选（semanticRank、keywordHit）。",
      "在线查询不重建索引，也不修改离线步骤状态。",
      "R4 与 K5 共用同一份候选字段，详情里可对照查看。",
    ],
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
