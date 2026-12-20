# A01–A08 候选包验收记录

- 任务：验收单 A01–A08。口径只执行，不改需求与验收原文。
- 候选版本：`mvp-20261220-b2975df-BMXRotNj`
- 静态包：`release/mvp-20261220-b2975df-BMXRotNj/`
- 预览：Q21 与 A01–A07 使用干净目录 `http://127.0.0.1:4177/`；A08 另复制到 `/tmp/a08-clean-mvp-20261220-b2975df-BMXRotNj/` 后在 `http://127.0.0.1:4178/` 独立预览。均未用开发服务器代替。
- 对应源码：分支 `chore/mvp-closeout`，基线 `master@b2975df`
- 日期：2026-12-20
- 环境：macOS，Orca 内置浏览器。A07 减少动效用 Chrome `--force-prefers-reduced-motion` 打开同一候选包。
- 总评：A01–A08 **通过**。A09、A10 **阻塞**，见文末。

截图目录：本目录 `docs/qa/`。

## A01 产品 / AC1 主线 — 通过

操作：S0 首屏发送，保持 1×，期间不暂停、不拖动、不切情景。墙钟从发送后起算。

| 观察点 | 实际 |
| --- | --- |
| 发送后约 20.6 秒 | 时钟 `00:19 / 01:30`，对话仅员工原句，无助手答复 |
| 约 33.1 秒 | 时钟 `00:31 / 01:30`，仍无最终答复 |
| 约 46.4 秒 | 时钟 `00:45 / 01:30`，汇合前仍无最终答复 |
| 约 80.4 秒 | 已到片尾，三句答复齐全 |
| 墙钟 93.1 秒 | 时钟 `01:30 / 01:30`，六阶段完成。落在 85–95 秒 |

片尾答复：TR-042 已通过；上海住宿上限 600 元；超出 50 元。[`a01-s0-end.png`](./a01-s0-end.png)

## A02 交互 / AC2 拆解 — 通过

操作：S0 发送后，按节点进入 32 个在线内部；再走 P4 选路、M1 汇合、K1–K5，并返回全景。点击已完成节点会跳到该访问起点，属既有控制器行为。

覆盖清单（进入时均看到输入、内部结构、输出、去向）：

`I1 I2 I3 P1 P2 P3 P4 T1 T2 T3 T4 R1 R2 R3 R4 R5 R6 M1 M2 M3 M4 G1 G2 G3 G4 G5 G6 G7 G8 V1 V2 V3`

结果：`PASS 32 / 32`，失败列表为空。

| 检查 | 实际 |
| --- | --- |
| P4 | 单号走工具轨，城市/类别/人群走检索轨。[`a02-p4-lanes.png`](./a02-p4-lanes.png) |
| M1 | 工具轨、检索轨均已到汇合口。[`a02-m1-merge.png`](./a02-m1-merge.png) |
| K1–K5 | 离线旁路可走到 K5；主时钟停在 `00:45 / 01:30`，时长不变。[`a02-k5.png`](./a02-k5.png) |
| 返回全景 | 回到「全景 · 32 个在线节点」，时钟未跳 |

## A03 业务 / AC3 溯源 — 通过

操作：S0 片尾依次点「已通过」「600 元」「50 元」，再从差额证据回到报价与制度原句，关闭后核对时钟。

| 断言 | 落点 |
| --- | --- |
| 已通过 | `证据 · 已通过 ← T4 整理字段`，本人申请 TR-042。[`a03-已通过.png`](./a03-已通过.png) |
| 600 元 | `证据 · 600 元 ← R6 重排选证`，演示版 v3 §4.2 原句。[`a03-600-元.png`](./a03-600-元.png) |
| 50 元 | `证据 · 50 元 ← M3 计算差额`，算式 `650 − 600 = 50 元/晚`。[`a03-50-元.png`](./a03-50-元.png) |
| 50 → U | 回到员工原句 650 元。[`a03-50-to-u.png`](./a03-50-to-u.png) |
| 50 → B | 回到制度原句 600 元。[`a03-50-to-b.png`](./a03-50-to-b.png) |

关闭后时钟仍为 `01:30 / 01:30`。页面只给差额与来源，无报销结论。

## A04 技术内容 / AC4 原理 — 通过

| 观察 | 实际 |
| --- | --- |
| R3 | 多个位置聚合成一条查询向量。[`a04-r3.png`](./a04-r3.png) |
| G2 | 每个 Token 保留一条向量，不池化。[`a04-g2.png`](./a04-g2.png) |
| G4 | 未来列被遮住，遮住位置不参与 Softmax。[`a04-g4.png`](./a04-g4.png) |
| G7 第一轮 | 已追加 1 枚，位置 1 复用、位置 2 本轮新写入。[`a04-g7-round1.png`](./a04-g7-round1.png) |
| G7 第二轮 | 已追加 2 枚，位置 1、2 复用、位置 3 本轮新写入。[`a04-g7-round2.png`](./a04-g7-round2.png) |

退出节点后主时钟仍停在进入时的播放位置。

## A05 业务 QA / AC5 异常 — 通过

按六情景表播放 S1–S5。各条停在计划终点，无死循环或无限等待动效。

| 情景 | 停点 | 实际答复与禁显 |
| --- | --- | --- |
| S1 | 等待 `00:17 / 00:17` 后补充，片尾 `01:14 / 01:14` | 先问「请提供出差申请编号」；补充后只答 TR-042 已通过；03B 跳过。[`a05-s1-end.png`](./a05-s1-end.png) |
| S2 | `00:33 / 00:33` | 只说明当前账号只能查询本人的申请；无记录、金额或引用。[`a05-s2-end.png`](./a05-s2-end.png) |
| S3 | `01:49 / 01:49` | 已通过，未找到适用上海住宿标准；无 600，不用北京替代。[`a05-s3-end.png`](./a05-s3-end.png) |
| S4 | `01:30 / 01:30` | 暂时无法确认审批；保留 600 与 50，不说未通过。[`a05-s4-end.png`](./a05-s4-end.png) |
| S5 | `01:30 / 01:30` | 员工只收到正确 50 元；500 仅在已拦截教学对照。[`a05-s5-end.png`](./a05-s5-end.png) |

## A06 系统 QA / AC6 一致性 — 通过

连续操作：S0 生成阶段继续后暂停 → 拖回 35 秒 → 切 S2 → 重播到结束。

| 步骤 | 实际 |
| --- | --- |
| 生成时暂停 | 时钟停在 `01:14 / 01:30`；1.2 秒后 transform 仍为 `matrix(0.6, 0, 0, 1, 0, 0)`。[`a06-paused.png`](./a06-paused.png) |
| 拖回 35 秒 | R4 进行中，可见事实只有 A；对话无 B、C、最终答复。[`a06-rewind-35000.png`](./a06-rewind-35000.png) |
| 切 S2 重播 | 对话为同事申请 TR-099，答复「当前账号只能查询本人的申请。」；对话与详情无 TR-042 记录、600 或 50 元。[`a06-s2-after-switch.png`](./a06-s2-after-switch.png) |

边界回归沿用同一候选版本上的 Q16、Q18 记录。

## A07 体验 QA / AC7 可访问性 — 通过

三种尺寸均在候选包上检查问题、步骤、控制和回复。整页无横滚，常驻「模拟演示」。

| 尺寸 | 首屏 | 片尾 |
| --- | --- | --- |
| 1366×768 | 问题、步骤、控制可见，无横滚。[`a07-d1366-first.png`](./a07-d1366-first.png) | 问题、步骤、三句答复、控制可见。[`a07-d1366-end-reply.png`](./a07-d1366-end-reply.png) |
| 1920×1080 | 三栏首屏完整。[`a07-d1920-first.png`](./a07-d1920-first.png) | 问题、步骤、答复、控制同屏。[`a07-d1920-end-reply.png`](./a07-d1920-end-reply.png) |
| 390×844 | 纵向可读，控制换行仍可用。[`a07-m390-first.png`](./a07-m390-first.png) | 首折可见回复溯源与阶段结果；对话区可见三句答复。[`a07-m390-end-firstfold.png`](./a07-m390-end-firstfold.png) [`a07-m390-end-chat.png`](./a07-m390-end-chat.png) |

键盘：Tab 到「发送并演示」，焦点环 3px 橙色描边，Enter 开始播放。[`a07-keyboard-send-focus.png`](./a07-keyboard-send-focus.png) 随后用键盘暂停、2×、时间轴 End 定位到片尾、进入 G2、打开原理、Esc 关闭后焦点回到「查看原理」、打开「50 元」证据、Esc 后焦点回到「50 元」、重播回到 `00:00`。S1 等待时 Tab 到可见「补充 TR-042」，Enter 后时长变为 `01:14`，对话出现 TR-042。[`a07-keyboard-paused.png`](./a07-keyboard-paused.png) [`a07-keyboard-end.png`](./a07-keyboard-end.png) [`a07-keyboard-g2.png`](./a07-keyboard-g2.png) [`a07-keyboard-principle.png`](./a07-keyboard-principle.png) [`a07-keyboard-claim-50.png`](./a07-keyboard-claim-50.png) [`a07-keyboard-replay.png`](./a07-keyboard-replay.png) [`a07-keyboard-s1-supplement-focus.png`](./a07-keyboard-s1-supplement-focus.png) [`a07-keyboard-s1-supplemented.png`](./a07-keyboard-s1-supplemented.png)

减少动效：`matchMedia('(prefers-reduced-motion: reduce)')` 为 true；播放中 `.progress` 与 `.transfer` 为 `display: none`。S0 以 2× 走完主线，片尾 `01:30 / 01:30`，三句答复齐全。[`a07-reduced-motion-ready.png`](./a07-reduced-motion-ready.png) [`a07-reduced-motion-mid.png`](./a07-reduced-motion-mid.png) [`a07-reduced-motion-end.png`](./a07-reduced-motion-end.png)

## A08 发布负责人 / 交付 — 通过

按 [docs/d27-handover.md](../d27-handover.md) 独立执行，未使用开发服务器：

1. 从 `release/mvp-20261220-b2975df-BMXRotNj/` 复制到干净目录 `/tmp/a08-clean-mvp-20261220-b2975df-BMXRotNj/`。
2. `VERSION` 为 `mvp-20261220-b2975df-BMXRotNj`；72 个文件哈希与 [candidate-manifest.sha256](../candidate-manifest.sha256) 一致。
3. `python3 -m http.server 4178 --bind 127.0.0.1 --directory /tmp/a08-clean-mvp-20261220-b2975df-BMXRotNj`。
4. 清单内文件 HTTP 均为 200。浏览器请求只落在 `127.0.0.1:4178`，已加载 IBM Plex Sans、IBM Plex Mono、Noto Serif SC。
5. 首屏只有预设问题和「首屏不显示答案」。[`a08-first-screen.png`](./a08-first-screen.png)
6. S0 走到片尾可见三句答复。[`a08-s0-end.png`](./a08-s0-end.png)
7. 刷新后回到预设首屏，时钟 `00:00 / 01:30`，无旧答复；`localStorage` 与 `sessionStorage` 为空。[`a08-reload-ready.png`](./a08-reload-ready.png)

构建验证：交接说明所记 `npm run check` 全绿。Q06 见 `tests/q06-validate.test.ts`。测试报告见本目录与 [q21-candidate-run.md](./q21-candidate-run.md)。

## A09 / A10 — 阻塞

- A09 需要五名首次观看者各自使用同一候选版本，不额外讲解，并按试用表独立记录。主人将安排这五人。本次试用尚未发生，执行人不能代看或代填，五格保持空白。
- A10 需要产品负责人核对七项 AC、静态交付、试用结果与缺陷复验后签署版本、结论、日期和交付位置。主人将安排签署。本次签署尚未发生，不能代签。签收记录保持空白。

阻塞解除条件：在同一候选版本 `mvp-20261220-b2975df-BMXRotNj` 上完成 A09 真人试用，并由产品负责人签署 A10。
