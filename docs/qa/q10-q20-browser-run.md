# Q10–Q20 浏览器实跑记录

- 任务：验收单 Q10–Q20。口径只执行，不改需求与验收原文。
- 被测版本：工作区 `chore/mvp-closeout`。Q10–Q20 在开发服务器执行；其后基线合入 `master@b2975df`（PR #4）。候选包复验见 Q21 与 A01–A08。
- 日期：2026-12-20
- 环境：本仓库 `npm run dev -- --host 127.0.0.1 --port 5175`，Orca 内置浏览器。Q19 另切 1366×768、1920×1080、390×844。Q20 减少动效用 Chrome `--force-prefers-reduced-motion` 打开同一地址。
- 操作：点选情景、发送、暂停、时间轴定位、进入节点内部、原理单步、补充、切情景、键盘与减少动效。开发自检不能代替本记录。
- 总评：**通过**。Q10–Q20 共 11 通过 / 0 失败。失败项已按 D 编号修复并复验原用例。

截图目录：本目录 `docs/qa/`。

## Q10 流程 QA / I1–I3、P1–P4、T1–T4 — 通过

操作：S0 发送 → 暂停 → 进入 I2、P2/P3/P4、T2/T3/T4；核对 20 秒双轨与 32 秒聚焦。

| 检查 | 实际 |
| --- | --- |
| 首屏 | 只有预设问题；发送后才执行。[`q10-first-screen.png`](./q10-first-screen.png) |
| I2 | 去首尾空白后非空，可启动编排；空白样例仅断言、不新增情景。[`q10-i2-blank-sample.png`](./q10-i2-blank-sample.png) |
| P3 | 检查必要参数、功能范围，缺项则追问。 |
| P4 | 单号走工具轨，城市/类别/人群走检索轨；仅检索样例只开检索、不等工具。[`q10-p4-retrieval-sample.png`](./q10-p4-retrieval-sample.png) |
| T2 / T3 / T4 | T2 才核对本人范围；T3 只读等待响应；T4 整理字段，结果等事件生效。 |
| 20 秒 | T1 与 R1 并行。[`q10-20s-parallel.png`](./q10-20s-parallel.png) |
| 32 秒 | 聚焦 R4，T4 完成，A 已整理，无最终回复。[`q10-32s-retest.png`](./q10-32s-retest.png) |

## Q11 检索 QA / R1–R6、K1–K5 — 通过

| 检查 | 实际 |
| --- | --- |
| R1 | 查询去掉单号与报价，检索句为「普通员工 上海 住宿 每晚 上限」。[`q11-r1.png`](./q11-r1.png) |
| R3 | 多位置聚合为一条查询向量，并排对照 G2 每 Token 一条。[`q11-r3.png`](./q11-r3.png) |
| R5 | 两路结果按片段去重。[`q11-r5.png`](./q11-r5.png) |
| R6 | 进行中不提前给 B；45 秒选出上海住宿原句，淘汰北京住宿与上海交通。[`q11-r6.png`](./q11-r6.png) [`q11-r6-done.png`](./q11-r6-done.png) |
| K1–K5 | 从 R6 进入离线建库，可走到 K5 双索引；返回后主时钟仍停在进入时位置。[`q11-k5.png`](./q11-k5.png) |

## Q12 业务 QA / M1–M4 — 通过

S0 48 秒进入 M2，列出正常、缺值、零值、相等、城市不一致、单位不一致样例：缺值不当零，相等不超标，口径不一致不计算。[`q12-m2-s0.png`](./q12-m2-s0.png)

52.999 秒 M3 公式仍为 `650 − 600 = ?`；53.000 秒得到 `650 − 600 = 50` 元/晚。[`q12-m3-formula.png`](./q12-m3-formula.png)

54 秒 M4 只带问题、A/B/C 事实与来源，不带完整会话身份。[`q12-m4-context.png`](./q12-m4-context.png)

## Q13 教学 QA / G1–G8 — 通过

复验基线：`chore/mvp-closeout` 工作区，开发服务器 `127.0.0.1:5175`，S0。点已完成节点会跳到该步起点，因此各步在活动区间内进入。

| 检查 | 实际 |
| --- | --- |
| G1 | 57.5 秒 Token 显示「每晚 / 600 / 元」；点 ID 后改为 1042 / 600 / 318。[`q13-g1-token.png`](./q13-g1-token.png) [`q13-g1-id-retest.png`](./q13-g1-id-retest.png) |
| G2 对照 R3 | 同屏给出 R3 一条查询向量 `q = [0.21, -0.08, 0.55, 0.33]`，G2 每个 Token 保留一条向量、不池化。[`q13-g2-retest.png`](./q13-g2-retest.png) |
| G3 | 逐 Token 列出 Q / K / V。[`q13-g3-qkv.png`](./q13-g3-qkv.png) |
| G4 | 原理步可见缩放分数、遮住未来列、Softmax，以及第 4 步 `× V` 加权汇总。[`q13-g4-retest.png`](./q13-g4-retest.png) [`q13-g4-v-sum.png`](./q13-g4-v-sum.png) |
| G5 | 层内残差加回 X 得 Y，再归一化与前馈，不虚构总层数。[`q13-g5-residual.png`](./q13-g5-residual.png) |
| G6 | 候选 50 / 60 / 其他，序列区只有已写入前缀「超出」，已追加 0 枚。[`q13-g6-candidates.png`](./q13-g6-candidates.png) |
| G7 两轮 | 72.000 秒尚未追加；74.000 秒追加 `[50]`，候选改为 元 74%；75.999 秒追加 `[元]`，两轮各一枚。[`q13-g7-before-append.png`](./q13-g7-before-append.png) [`q13-g7-round1.png`](./q13-g7-round1.png) [`q13-g7-round2.png`](./q13-g7-round2.png) |
| G7 历史 K/V | 74 秒可见位置 1 复用、位置 2 本轮新写入；原理第 2 步高亮缓存。[`q13-g7-kv-principle.png`](./q13-g7-kv-principle.png) |
| 手动往返 | 在 74 秒把原理从 1/3 走到 3/3 再退回 1/3，已追加仍为 1 枚，时钟仍 01:14。[`q13-g7-principle-roundtrip.png`](./q13-g7-principle-roundtrip.png) |
| G8 | 77.999 秒尚未还原草稿，员工侧无结论；78.000 秒还原完整待核验草稿，仍未交付。文案写明截断不作成功交付。[`q13-g8-before-end.png`](./q13-g8-before-end.png) [`q13-g8-complete-retest.png`](./q13-g8-complete-retest.png) |

## Q14 业务 QA / V1–V3 — 通过

S0 在 V1 活动期间即可看到运行时逐字段核验通过，申请状态、住宿上限、差额分别对上 A/B/C。[`q14-v1-s0-retest.png`](./q14-v1-s0-retest.png) 82.000 秒草稿状态为通过，员工侧才出现第一句「已通过」。[`q14-v1-82s.png`](./q14-v1-82s.png) 核验样例含缺来源、单位不符、不完整草稿，不新增情景。[`q14-v1-samples.png`](./q14-v1-samples.png)

片尾可点「已通过」「50 元」。差额证据落到 M3 算式，并可回到原问题 650 元与制度 600 元；关闭不跳时。[`q14-claim-approved.png`](./q14-claim-approved.png) [`q14-claim-delta.png`](./q14-claim-delta.png)

## Q15 交互 QA / S1 — 通过

17 秒等待并显示「请提供出差申请编号」。未补充时拖到 20 秒仍停在 17 秒。[`q15-s1-wait.png`](./q15-s1-wait.png)

补充后追问与 TR-042 各一次。退到 17 秒保留补充；退到 16.999 秒撤销补充与后续。[`q15-s1-undo.png`](./q15-s1-undo.png) 片尾 01:14 只答「TR-042 已通过」，03B 跳过。[`q15-s1-end.png`](./q15-s1-end.png)

## Q16 隔离 QA / S2、S5 — 通过

S2 片尾对话只有「当前账号只能查询本人的申请。」可见文本、隐藏节点文本、`aria-label` 均无同事记录、600 或存在性暗示；提问中的 TR-099 保留。[`q16-s2-end-retest.png`](./q16-s2-end-retest.png)

S5 以拦截事件 80.000 秒为 e：

| 位置 | 实际 |
| --- | --- |
| 79.999 秒 | 可见文本与无障碍树均无 500；V1 差额为待核验。[`q16-s5-79999-retest.png`](./q16-s5-79999-retest.png) [`q16-s5-v1-pending.png`](./q16-s5-v1-pending.png) |
| 80.000 秒 | 仅教学对照出现「错误草稿：超出 500 元」；对话仍无助手结论。[`q16-s5-80000-retest.png`](./q16-s5-80000-retest.png) |
| 回退 79.999 秒 | 500 对照消失。[`q16-s5-rewind-retest.png`](./q16-s5-rewind-retest.png) |

先前用 `documentElement.innerHTML` 查到的 `500`/`600` 来自字体 `font-weight` 与快照 ref，不是业务泄露。

## Q17 交互 QA / S3、S4 — 通过

S3：45 秒 R6 首次失败，R1 进入第 2 次；沿「R1 构建查询 →」回边进入第二轮。第二轮 R2 过滤条件不变。工具轨 T3 只完成一次。70 秒汇合，109 秒结束，答复不含 600，也不用北京替代。[`q17-s3-backedge-45s.png`](./q17-s3-backedge-45s.png) [`q17-s3-r1-second.png`](./q17-s3-r1-second.png) [`q17-s3-end.png`](./q17-s3-end.png)

在第二轮 R6 进行中点「第 1 次」，时钟回到 40 秒，画面不出现第二次失败结果。[`q17-s3-attempt1-no-future.png`](./q17-s3-attempt1-no-future.png)

S4：30 秒 T3 进入第 2 次；35 秒默认聚焦 R4，T3 显示「失败 · 第2次」，T4 跳过。点 T3 可见第 1/2 次；回到第 1 次不泄露第二次超时结果。45 秒汇合，90 秒结束，说明暂时无法确认审批，并保留 600 与 50，不说未通过。[`q17-s4-35s-focus-r4.png`](./q17-s4-35s-focus-r4.png) [`q17-s4-t3-attempts.png`](./q17-s4-t3-attempts.png) [`q17-s4-t3-attempt1.png`](./q17-s4-t3-attempt1.png) [`q17-s4-end-retest.png`](./q17-s4-end-retest.png)

## Q18 回归 QA / 全站一致性 — 通过

总览「下一步 / 上一步」双向经过 0 / 8 / 20 / 45 / 56 / 78 / 90 秒。展开后 31 → 32 → 36 秒可前进也可退回。

32 秒点活动中的 R4 不跳时；点已完成的 T4 跳到 30 秒起点。[`q18-t4-jump-start.png`](./q18-t4-jump-start.png) S2 点未选检索轨只解释、不跳时。[`q18-s2-unselected-r1.png`](./q18-s2-unselected-r1.png)

2× 定位与直接定位到 35 秒后，事实与对话一致。[`q18-35s-after-rate-seek.png`](./q18-35s-after-rate-seek.png)

生成阶段暂停后，进度条 transform 与时钟在 1.2 秒内不变。[`q18-gen-paused-1.png`](./q18-gen-paused-1.png) [`q18-gen-paused-2.png`](./q18-gen-paused-2.png) 拖回 35 秒后 B/600 消失。[`q18-rewind-35000.png`](./q18-rewind-35000.png) 切 S2 重播到结束，可见文本无 TR-042、600、50 元。[`q18-s2-after-switch.png`](./q18-s2-after-switch.png)

## Q19 视觉 QA / 设备 — 通过

三种尺寸均查看首屏、20 秒并行、原理、片尾、证据、S2 跳过、S4 重试。`scrollWidth` 等于视口宽，无整页横滚；控件仍在。首屏可见「模拟演示」；打开原理后可见「原理示意」。

- 1366×768：[`q19-d1366-ready.png`](./q19-d1366-ready.png) [`q19-d1366-parallel.png`](./q19-d1366-parallel.png) [`q19-d1366-principle-badge.png`](./q19-d1366-principle-badge.png) [`q19-d1366-retry.png`](./q19-d1366-retry.png) [`q19-d1366-skip.png`](./q19-d1366-skip.png) [`q19-d1366-end.png`](./q19-d1366-end.png) [`q19-d1366-evidence.png`](./q19-d1366-evidence.png)
- 1920×1080：[`q19-d1920-ready.png`](./q19-d1920-ready.png) [`q19-d1920-parallel.png`](./q19-d1920-parallel.png) [`q19-d1920-principle.png`](./q19-d1920-principle.png) [`q19-d1920-retry.png`](./q19-d1920-retry.png) [`q19-d1920-skip.png`](./q19-d1920-skip.png) [`q19-d1920-end.png`](./q19-d1920-end.png) [`q19-d1920-evidence.png`](./q19-d1920-evidence.png)
- 390×844：纵向可读，窄屏控制换行但仍可用。[`q19-m390-ready.png`](./q19-m390-ready.png) [`q19-m390-parallel.png`](./q19-m390-parallel.png) [`q19-m390-principle.png`](./q19-m390-principle.png) [`q19-m390-retry.png`](./q19-m390-retry.png) [`q19-m390-skip.png`](./q19-m390-skip.png) [`q19-m390-end.png`](./q19-m390-end.png) [`q19-m390-evidence.png`](./q19-m390-evidence.png)

状态同时使用文字与符号（如「✓ 完成」「! 失败」「– 跳过」），不只靠颜色。

## Q20 无障碍 QA / 键盘及减少动效 — 通过

不用鼠标完成：Tab 到情景卡并用 Enter 选择、发送、暂停、2×、时间轴方向键、进入 P3/R3、补充 TR-042、原理下一步、打开 50 元证据、Esc 关闭、重播。

焦点环为 3px 橙色描边。[`q20-focus-ready.png`](./q20-focus-ready.png) 关闭原理后焦点回到「查看原理」。[`q20-principle-focus-return.png`](./q20-principle-focus-return.png) 关闭证据后焦点回到「50 元」。[`q20-evidence-keyboard.png`](./q20-evidence-keyboard.png)

`aria-live` 在同一步 1 秒与 2 秒文案相同，进入 8 秒路由后才换成下一步说明。

首次关闭原理时焦点曾落到「返回全景」。已改 `src/ui/GraphPanel.tsx`，复验后回到触发按钮。

减少动效：`prefers-reduced-motion: reduce` 生效后，`.progress` / `.transfer` 为 `display: none`；S0 仍可走到 90 秒并给出完整三句答复。[`q20-reduced-motion-end.png`](./q20-reduced-motion-end.png)

## 本轮复验涉及的修复

| 失败现象 | 归属 | 复验 |
| --- | --- | --- |
| 关闭原理后焦点未回到「查看原理」 | D25 / D26 | Q20 复验通过 |
| I2 / P4 未展示空白与仅检索断言样例 | D19 | Q10 复验通过 |

此前实现缺口（详情卡 `localProgress`、G7 历史 K/V、运行时 V1 字段核验）已在本分支补上，并纳入上述浏览器记录。
