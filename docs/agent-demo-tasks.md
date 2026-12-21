# 企业问答 Agent 演示站｜MVP 并行开发任务单

**拆解稿 v0.1 · 2026-12-19**　[需求 v0.1（待评审）](./agent-demo-mvp.md) · [架构 v0.2.1](./agent-demo-architecture.md) · [测试与最终验收任务单](./agent-demo-acceptance.md)

**状态盘点 v1 · 2026-12-20 · 依据 master@b92a69a**

目标是交付一个能暂停、回退、切换六个情景并追溯答案的中文静态演示站。按目前的预设问题、虚构数据、2D 单页方案拆解；技术栈、协作边界和交付检查统一遵循 [AGENTS.md](../AGENTS.md)。不含真实问答服务、自由输入、后台、通用工作流引擎或 3D。本文是排期和认领依据，不代表需求已签字或功能已实现。

## 1. 怎么并行开工

| 批次 | 可以并行分派的任务 | 何时进入下一阶段 |
| --- | --- | --- |
| 首批：独立准备 | 工程 D01、契约 D02、关键帧 D03、测试基准 Q01 可立即分别认领 | D01、D02 合并并跑通样例后，各线使用同一套类型和命令；关键帧不阻塞核心 |
| ① 无界面核心 | 内容 D04–D05、计划 D06/D08、投影 D07/D09、校验 D10、播放器 D11–D13；QA 同步编写 Q02–Q08；界面可用样例独立开发 | 先用 Q02 核对 S0，再完成 Q03–Q08；真实核心通过后再合入 D18 |
| ② 最小原型 | D14–D17 各做一块界面，D18 接真实运行；QA 准备六路径操作脚本 | Q09 实跑六情景通过即可，不等定制动画和逐项评审截图 |
| ③ 完整 MVP | D19–D25 分镜与适配并行，D26 收口；按模块滚动执行 Q10–Q20 | D27 产出候选静态包，Q21 复核；变更后只以最后一个候选版本签收 |
| ④ 统一验收 | 同一候选包上 A01–A07 分项并行、A08 核交付；通过后 A09 独立试用，A10 汇总 | 七项 AC、交付与试用分别有结论；缺一项不能记为整体验收通过 |

**认领规则**：下表“前置”指交付、合并前必须完成的任务，不限制提前写样例或测试。`—` 表示无前置。角色是建议分工，不是已指派人员。同一人可兼任多项；同一任务只设一个主责。末列依次填 `负责人 / 状态 / 交付链接`，开发状态用待领、进行中、待测、已完成、阻塞。提交时附自检命令或复现步骤，联调失败退回对应任务。集成人按 ID 更新两份表，不另抄状态。

**避免并行冲突**：D01 的负责人维护根入口、依赖、锁文件、构建配置和模块注册，其他人只提交所属模块及局部样式。D02 负责人统一改共享类型和样例；变更先通知所有使用方。`core/plan`、`core/project` 各自串行扩展，不按六个情景复制六套实现。下列路径仅划分写入范围，不要求拆包。测试按 Q 编号分文件，预期值不能由被测代码生成。

## 2. 开发任务

### 基础、内容与无界面核心

| ID | 主责 / 写入范围 | 前置 | 交付物与完成条件 | 负责人 / 状态 / 链接 |
| --- | --- | --- | --- | --- |
| D01 | 工程 / 根目录 | — | 按 [质量检查与交付规范](../.agents/rules/quality.md) 配置 ESLint、严格类型检查、单测、构建与统一 `check`；提供安装、启动和预览说明，验证正常通过及违规阻断 | — / 已完成 / `package.json:8-14`、`eslint.config.js`、`tsconfig.app.json:21`、`README.md:9-21`、`.github/workflows/check.yml` |
| D02 | 架构 / 共享类型、样例 | — | 按架构 §3 定义步骤、情景、实例、事件、事实、消息片段、断言、Plan、Frame 和控制命令；给出首屏、32 秒、S1 等待、片尾样例供各线对接，区分可见数据与底稿 | — / 已完成 / `src/types/contract.ts`、`src/content/samples.ts:5-28`；`tests/d02-samples.test.ts` 引用首屏、32 秒、S1 等待、片尾样例并核对可见数据 |
| D03 | 交互 / 图谱与分镜 | — | 交付[交互与动画分镜设计](./agent-demo-storyboard.md)与[可点击全景](./storyboard/chain.html)，可进入各节点、查看内部结构、沿上下游走查并返回；补充并行查证、模型解码、答案溯源关键帧及窄屏说明，标清焦点、回流/重试、跳过、两类标识，记录评审结论 | — / 已完成 / 主人评审通过。评审人：主人；日期：2026-12-20；结论：通过。见 [docs/agent-demo-storyboard.md](./agent-demo-storyboard.md) 文首与文末评审记录 |
| D04 | 内容 / `content/` 在线目录、S0 | D01、D02 | 录入需求 §4 的 32 步、讲解、四栏内容、状态变化、时长和事件定义；S0 维护 U/S/A/B 与 C 的来源关系，字段与制度原文按需求 §2 校对 | — / 已完成 / `src/content/steps.ts:3-36`、`:46-505`；`src/content/fixtures.ts:91-104`；`src/content/public.ts:3-7`；`src/core/plan/index.ts:170-219`、`:497-536`；`tests/q01-baseline.test.ts:6-16` |
| D05 | 内容 / `content/` S1–S5 | D04 | 五份差异数据、追问/拒绝/部分答复模板及故障点；S2 无同事记录，S3 无可用上海住宿条款，S5 错值仅作核验输入 | — / 已完成 / `src/content/fixtures.ts:29-88`；`src/content/public.ts:16-46`；`src/core/plan/index.ts:284-341`、`:344-381`、`:397-472`、`:474-492`；`tests/q04-s2-s5.test.ts`、`tests/q05-s3-s4.test.ts` |
| D06 | 核心 / `core/plan` 主线 | D01、D02 | 纯函数拼接串行及并行段，分支取最大结束时间；生成唯一 `Plan.events`、实例、实际时长、阶段停点和实例起止停点，去重升序；S0 样例 90 秒 | — / 已完成 / `src/core/plan/index.ts:55-69`、`:89-157`、`:382-383`；S0 实例 32 个、`durationMs=90000`；`tests/q02-s0.test.ts:9-20`、`tests/q08-controller.test.ts:8-12` |
| D07 | 核心 / `core/project` 主线 | D01、D02 | 从空状态按 `atMs <= t` 重放，同刻先提交全部结束再转移；派生活动实例、步骤差异、进度、事实、消息和断言。M2 校口径、M3 算差额，交付后才有对应引用 | — / 已完成 / `src/core/project/index.ts:134-159`；`src/player/frame.ts:46-56`；`tests/q02-s0.test.ts:22-60` |
| D08 | 核心 / `core/plan` 变体 | D05、D06 | 依架构 §4.1 展开选路、等待、一次重试及跳过；S1 两计划保留相同 `waitPoint.atMs`，重试有独立实例键；未走分支无实例，不固定总时长 | — / 已完成 / `src/core/plan/index.ts:284-341`、`:344-355`、`:376-381`；S1 未补充 17s / 补充后 74s，S3 109s，S4 90s；`tests/q03-s1.test.ts:8-12`、`tests/q05-s3-s4.test.ts` |
| D09 | 核心 / `core/project` 变体 | D05、D07 | 支持同刻追问与补充、拒绝、缺证据和超时；V1 校验完整性、字段、来源及授权，失败丢弃草稿。S5 拦截事件才开放教学对照，安全模板只读可用事实 | — / 已完成 / `src/core/project/verify.ts` 运行时逐字段核验；`src/core/project/index.ts` 在 `verify_pass`/`verify_block` 调用；`tests/d09-verify.test.ts`；浏览器见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) Q14、Q16 |
| D10 | 工程 / 构建前校验 | D04、D08 | 六情景含 S1 前后共七份计划接入构建检查；非法引用、重复键、非正时长、同轨重叠、越界事件、先用后有源、多次重试均阻断并指出情景和步骤 | — / 已完成 / `src/core/validate/index.ts`、`scripts/validate-content.ts`；`tests/q06-validate.test.ts` 逐项注入非法引用、同轨重叠、越界事件、先用后有源、多次重试 |
| D11 | 播放 / `player/clock` | D01、D02 | 单 `requestAnimationFrame`，时间戳锚点驱动，支持测试时钟；变速先结算，暂停取消帧，页面隐藏暂停；按运行编号及播放态过滤旧帧 | — / 已完成 / `src/player/clock.ts`、`src/App.tsx:18-47`；`tests/q07-clock.test.ts` 覆盖隐藏后返回须手动继续 |
| D12 | 播放 / `player/` 控制器 | D08、D09、D11 | 单 reducer 管理发送、暂停、继续、速率、定位、单步、重播、换情景；区分首屏和 0ms，等待优先于结束；S1 所有入口受限，回退越界撤销补充并重建计划 | — / 已完成 / `src/player/reducer.ts:18-348`；`src/App.tsx:11-13`；`tests/q03-s1.test.ts`、`tests/q08-controller.test.ts`、`tests/d26-chain.test.ts:110-127` |
| D13 | 播放 / `player/` 焦点与画面 | D12 | 组装唯一可见 Frame；实现自动/手动焦点、可达性、原理/离线局部步号与证据查看；关闭恢复原位置，不另启时钟，片尾保留结果而无活动实例 | — / 已完成 / `src/player/frame.ts:34-62`、`:302-463`；`tests/q08-controller.test.ts:14-33`、`tests/q02-s0.test.ts:50-59`、`tests/d26-chain.test.ts:21-29`、`:76-108`、`:142-147` |

### 最小三栏原型

四个面板先对 D02 样例工作。只读各自的显示数据并派发命令，不能读情景底稿、自行推断结果或另开计时器。

| ID | 主责 / 写入范围 | 前置 | 交付物与完成条件 | 负责人 / 状态 / 链接 |
| --- | --- | --- | --- | --- |
| D14 | 前端 / `ui/shell`、`ui/controls` | D01、D02 | 桌面三栏、六情景示例卡、常驻“模拟演示”、发送与播放条；含总览/展开、前后步、拖动、0.5×/1×/2×、重播及各态可用性 | — / 已完成 / `src/App.tsx`、`src/ui/Controls.tsx`；浏览器 Q10、Q18、Q19 见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| D15 | 前端 / `ui/graph` | D01、D02 | 固定六阶段、SVG 条件边与可聚焦节点；同时显示并行进度、等待原因、失败及跳过，图标配文字；可选具体执行实例 | — / 已完成 / `src/ui/GraphPanel.tsx`；Q10 20 秒双轨、Q17 重试实例、Q18 活动换焦见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| D16 | 前端 / `ui/detail` | D01、D02 | 32 步共用输入→动作→输出→去向卡、状态变化和 `localProgress`；输出按事件揭示，未选及被阻断步骤只解释原因 | — / 已完成 / Q10 32 秒详情卡见 [`docs/qa/q10-32s-retest.png`](./qa/q10-32s-retest.png)；2026-12-21 详情改为输入信息/执行的逻辑介绍/技术实现/输出结果四段，37 步技术实现见 `src/content/chain.ts` 与 `src/ui/detailExtras.ts`，回归见 `tests/t23-node-detail.test.ts` |
| D17 | 前端 / `ui/chat`、`ui/evidence` | D01、D02 | 员工消息、S1 补充、分句交付与可点击断言；按 `claimId` 打开事实与来源，关闭原位返回；无草稿、无字符串猜链接 | — / 已完成 / `src/ui/ChatPanel.tsx`；Q14 断言反查与关闭不跳时见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| D18 | 集成 / 应用入口 | D13、D14、D15、D16、D17、Q02、Q03、Q04、Q05、Q06、Q07、Q08 | 替换样例，接入真实计划、投影、时钟、四面板与命令；交付可运行原型与启动说明，供 Q09 逐条试跑 | — / 已完成 / `src/App.tsx`、`README.md`；Q02–Q08 已按验收单补断言并通过；Q09 见 [docs/q09-browser-run.md](./q09-browser-run.md) |

### 定制镜头、适配与交付

每个镜头负责人同时负责对应的 `content/` 局部素材和 `ui/` 镜头，不改在线步骤时长或业务事件。共用 D13 的可见数据与局部查看接口；如需补字段，交 D02 负责人合入。主线进度决定动画，局部子动作只用手动步号。

| ID | 主责 / 写入范围 | 前置 | 交付物与完成条件 | 负责人 / 状态 / 链接 |
| --- | --- | --- | --- | --- |
| D19 | 编排 / `graph`、接收与工具 | D03、Q09 | I1–I3、P1–P4、T1–T4：区分输入与身份、任务拆分、功能前提与资源授权、只读查询；呈现并行汇合、P3 回流、R6→R1、T3 自环与尝试序号 | — / 已完成 / Q10、Q15、Q17 浏览器记录见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| D20 | 检索 / `retrieval` | D03、Q09 | R1–R6：参数与范围筛选、查询池化、语义和关键词召回、去重、重排、选证与淘汰原因；点图不决定名次，向上下文传原文和来源 | — / 已完成 / Q11 浏览器记录见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| D21 | 知识准备 / `offline` | D03、Q09 | “知识从哪里来？”入口与 K1–K5 有序旁路：导入版本、按条款切片、附权限与生效信息、向量化、双索引；可双向单步，不计在线时长 | — / 已完成 / Q11 往返 K1–K5 见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| D22 | 计算 / `merge` | D03、Q09 | M1–M4：列出已结束与未解决项、对齐适用口径、显示带来源的算式和上下文卡；不把失败当成功，不自行重算金额 | — / 已完成 / `src/core/project/merge.ts`；Q12 见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| D23 | 模型 / `generation` | D03、Q09 | G1–G8：分词与 ID、逐 Token 向量、Q/K/V、因果遮罩、层结构、候选概率、两轮追加与缓存、停止还原；与 R3 并排对照，示例只取本情景可见材料 | — / 已完成 / G7 历史 K/V 可见；Q13 见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| D24 | 核验与溯源 / `verification`、`evidence` | D03、Q09 | V1–V3：逐字段核验、已拦截对照、分句交付和反向高亮；沿断言回到实例与原文，C 可分别回 U、B。片尾提供回看与换情景 | — / 已完成 / Q14、Q16 见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| D25 | 体验 / 布局、共享控件与焦点 | D03、Q09 | 窄屏固定摘要与阶段、纵向分支和底部控制；键盘等价操作、关闭归还焦点、按步播报、减少动效和“原理示意”标识。各镜头内部适配由 D19–D24 各自完成 | — / 已完成 / Q19、Q20 见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md)；关闭原理后焦点回到「查看原理」 |
| D26 | 集成 / 镜头注册与联调 | D19、D20、D21、D22、D23、D24、D25 | 在全景中接通各节点内部结构、跨组上下游、离线入口及溯源高亮，核对返回定位、共用 Frame 与静态降动效路径；交付完整站点供浏览器回归 | — / 已完成 / Q10–Q20 浏览器回归见 [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md)。`src/ui/SceneLens.tsx` 仍未接入入口，运行镜头走 `GraphPanel` / `NodeInterior` |
| D27 | 发布 / 构建与交接说明 | D26、Q10、Q11、Q12、Q13、Q14、Q15、Q16、Q17、Q18、Q19、Q20 | 执行 [质量检查与交付规范](../.agents/rules/quality.md) 的 `check`，通过后以本次构建产物生成带唯一版本号的静态候选包；附预览/部署步骤、素材与字体、对应源码版本、检查与测试记录及已知问题 | — / 已完成 / 候选版本 `mvp-20261220-b2975df-BMXRotNj`；[docs/d27-handover.md](./d27-handover.md)、[docs/candidate-manifest.sha256](./candidate-manifest.sha256) |

## 3. 交接与追踪

- 开发提交写明 `D 编号、版本、变更范围、自检结果、待验证 Q 编号`。测试和验收分别在[测试与最终验收任务单](./agent-demo-acceptance.md)登记，不把开发自检当成验收。
- 失败记录 `版本、情景、操作或毫秒位置、期望、实际、证据、归属 D 编号`。原负责人修复，测试负责人复验原用例及受影响路径。涉及计划、投影或播放器共用逻辑时重跑核心组及六情景联调。
- [架构评审 §4.2](./tmp-architecture-review.md)作为决策追踪，按测试单映射批量回填实测结果。同一日志可支撑多项，不要求逐项截图；S1 撤销行为必测，提示文案可选。

## 4. 测试任务状态（Q01–Q21）

本表只回写盘点状态，验收口径仍以[测试与最终验收任务单](./agent-demo-acceptance.md)为准。A01–A10 的签收结论写在验收单，不在本表重复。

| ID | 主责 / 层级 | 负责人 / 状态 / 证据 |
| --- | --- | --- |
| Q01 | QA / 独立基准 | — / 通过 / `tests/q01-baseline.test.ts` 列出各路径实例顺序、事件边界、可见与禁显字段，并核对时间点与六情景表 |
| Q02 | 核心测试 / S0 | — / 通过 / `tests/q02-s0.test.ts` 覆盖时间点表、直接定位、片尾回退，以及同一毫秒事实、消息、活动实例与引用；进度在 0–1 |
| Q03 | 核心测试 / S1 | — / 通过 / `tests/q03-s1.test.ts` 覆盖未确认时播放、拖动、点节点、单步不可越界，以及 w / w−1 撤销 |
| Q04 | 核心测试 / S2、S5 | — / 通过 / `tests/q04-s2-s5.test.ts` |
| Q05 | 核心测试 / S3、S4 | — / 通过 / `tests/q05-s3-s4.test.ts` |
| Q06 | 工程测试 / 构建 | — / 通过 / `tests/q06-validate.test.ts` 逐项注入 D10 非法数据 |
| Q07 | 播放测试 / 时钟 | — / 通过 / `tests/q07-clock.test.ts` 覆盖隐藏后返回须手动继续；Q18 浏览器核对暂停冻结 |
| Q08 | 播放测试 / 控制器 | — / 通过 / `tests/q08-controller.test.ts` 区分 ready/发送/0ms/waiting/ended，并覆盖总览停点、不可达解释、关闭查看恢复 |
| Q09 | 联调 QA / 最小原型 | — / 通过 / [docs/q09-browser-run.md](./q09-browser-run.md) |
| Q10 | 流程 QA / I1–I3、P1–P4、T1–T4 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q11 | 检索 QA / R1–R6、K1–K5 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q12 | 业务 QA / M1–M4 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q13 | 教学 QA / G1–G8 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q14 | 业务 QA / V1–V3 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q15 | 交互 QA / S1 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q16 | 隔离 QA / S2、S5 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q17 | 交互 QA / S3、S4 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q18 | 回归 QA / 全站一致性 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q19 | 视觉 QA / 设备 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q20 | 无障碍 QA / 键盘及减少动效 | — / 通过 / [docs/qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q21 | 发布 QA / 静态包 | — / 通过 / [docs/qa/q21-candidate-run.md](./qa/q21-candidate-run.md)；候选版本 `mvp-20261220-b2975df-BMXRotNj` |

## 盘点说明

**四档定义**

- `已完成`：实现与该条完成条件都满足，且有测试或门禁覆盖。
- `待验`：能找到对应实现，但从现有测试或门禁看不出完成条件是否全部满足。
- `未开工`：找不到实现或规定交付物。
- `不适用`：当前方案已取消的项。本次盘点没有取消项。

**判断口径**

- 依据 `master@b92a69a` 的 `src/`、`tests/`、`scripts/`、`package.json`、`docs/` 与 `.github/`，对照各条「交付物与完成条件」。
- 本次在该提交上执行 `npm run check`：lint、typecheck 通过；Vitest 9 个文件、35 条测试通过；构建前校验七份计划通过。
- 开发自检和逻辑单测不能代替 Q09–Q21 的浏览器记录。验收单末列仍为待领，本次不改该文件。
- 链接列只写仓库内证据路径。负责人列保持 `—`，因为任务单原先未指派到人。

**文档要求与现状不一致**

- 本任务单与验收单在盘点前仍全部为「待领」，与仓库里已有的工程、核心、界面和 Q01–Q08 测试不符。
- D03 交付物要求记录评审结论。盘点当时 `docs/agent-demo-storyboard.md` 文首仍写「D03 待评审」。2026-12-20 主人已确认评审通过，现行结论以文首和文末评审记录为准。
- 任务单把内容目录写成 `content/`，实际代码在 `src/content/`。
- D01 要求分别引入 lint 违规和类型错误确认阻断；仓库没有留下这次过程记录，本次未重做破坏性验证。
- D02 样例写在 `src/content/samples.ts`，应用入口和测试都未引用这些函数。
- D09 完成条件要求 V1 校验完整性、字段、来源及授权。现状是计划按情景写入 `verify_pass` / `verify_block`，投影只回放事件。
- D10 / Q06 的校验代码覆盖了完成条件中的各类非法项，但 Q06 测试没有逐项注入。
- D16 要求详情卡展示 `localProgress`。`Frame.detail.localProgress` 有值，`src/ui/DetailPanel.tsx` 没有渲染。
- D23 / Q13 要求可查看 G7 历史 K/V 复用。`src/content/steps.ts` 的原理步号有该文案，`src/ui/NodeInterior.tsx` 没有对应缓存画面。
- `src/ui/SceneLens.tsx` 仍保留旧镜头组件，应用入口改用 `GraphPanel` / `NodeInterior`。
- D27 要求带唯一版本号的静态候选包和交接说明。仓库只有可重复执行的 `npm run build` 与 README 预览命令，没有候选包、版本清单、测试记录和已知问题列表。
- Q01–Q03、Q06–Q08 已有测试文件，但断言范围窄于验收单原文，因此记为待验。Q09–Q21 没有执行证据，记为未开工。
- 本次盘点未做浏览器走查。D14–D26 的界面与镜头因此记为待验，不代表这些模块没有代码。
- 2026-12-20 收口后，上表状态与证据列已按实测回写。历史盘点条目保留原文，不再代表当前缺口。D03 已由主人于 2026-12-20 评审通过。D01–D27、Q01–Q21、A01–A08 已有通过记录。A09 保持未通过：主人已于 2026-12-20 结束 MVP，试用未执行，试用表保持空白，不能代看、不能代填。A10 记录主人 2026-12-20 结束并归档的决定；签收栏如实写试用未闭环，结论为按主人决定结束需求，不填试用全过，也不记为整体验收通过。候选版本仍为 `mvp-20261220-b2975df-BMXRotNj`。验收口径以[验收单](./agent-demo-acceptance.md)为准。
