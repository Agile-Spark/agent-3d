# 迭代手册｜用 Orca 跑这个项目

**v0.2 · 由 3D 维护**　项目登记：[project.json](./project.json) · 确认版需求：[requirements/](./requirements/README.md) · 已关闭需求：[archive/](./archive/README.md) · 既有 MVP 基线：[agent-demo-mvp.md](./agent-demo-mvp.md) · 任务与排期：[agent-demo-tasks.md](./agent-demo-tasks.md) · 验收：[agent-demo-acceptance.md](./agent-demo-acceptance.md)

本文只说"怎么转"，不改需求与验收口径。三类事实源分工固定：

| 事实 | 唯一来源 | 说明 |
| --- | --- | --- |
| 需求、交付条件、验收标准 | 仓库 `docs/` | 正式需求以 `docs/requirements/` 的确认版为准；既有 MVP 仍以 `docs/agent-demo-*.md`、`docs/q09*` 等历史基线为对照。不在别处抄第二份 |
| 任务执行状态 | Orca Item | 进行中 / 待你决定 / 外部等待 / 完成 |
| 代码评审与 CI | GitHub PR | 只有 PR 与 CI 结果以 GitHub 为准 |

项目其他人或其他环境 clone 本仓库后，应能看到当前确认需求、设计、验收口径和历史结论。Bot 家目录只留草稿；确认后回写 `docs/requirements/<需求短名>/`。关闭后的需求整夹放到 `docs/archive/<需求短名>/`，不删历史。

`docs/agent-demo-*.md`、`docs/q09*`、`docs/qa/` 等是既有 MVP 基线，继续保留。新需求走 `docs/requirements/`，每条至少包含 `requirement.md`、`decisions.md`、`acceptance.md`；有界面时确认稿放 `design/`，可附 `design/README.md`。

## 1. 一轮迭代的五个环节

1. **计划**：从当前确认版需求及其任务拆解取一个批次，每个任务建一个 Orca Item，`--done-means` 写可验证的完成条件（一般以 `npm run check` 全绿为底线，再补该任务自带的断言）。既有 MVP 批次仍对照任务单 D 编号。
2. **派工**：每个 Item 起一个 worker，独立 worktree，spec 里写死写入范围，避免同文件并行冲突。同时在跑的 worker 不超过 4 个。
3. **推进**：worker 报完成后 Item 进"待测"；需要主人拍板的进 needs-you 并附一句具体问题；等外部事件（CI、评审、他人回复）的进 waiting，不占着我。
4. **门禁**：合并前一律 `npm run check`；构建会先校验七份计划，所以内容类改动也必须过这一关。验收阶段各验收项各一个 Item，全部挂在**同一个候选包**上。
5. **收尾**：关掉本轮迭代 Item，把本轮结论回写到对应需求的 `acceptance.md` 与证据索引。合并、发布、线上核验仍需单独授权和证据，不能把"合并且门禁通过"当成业务验收或结项。

## 2. 状态约定

| 阶段 | Orca Item 状态 |
| --- | --- |
| 已排期未开工 | 不建 Item（避免空看板），计划确认后再建 |
| 有 worker 在跑 | 进行中 |
| worker 报完待验证 | 进行中 + 注释"待测" |
| 等你决策 / 等评审 | needs-you（附一句问题） |
| 等 CI、等外部回复 | waiting（附唤醒条件） |
| 合并且门禁通过 | Item 可记为执行完成；业务验收与结项另看确认版 AC、主人授权和证据 |

## 3. 自动化（守夜，不派人手）

| 名字 | 触发 | 干什么 |
| --- | --- | --- |
| 每日站会 | 工作日 09:30 | 汇总昨天完成的 Item、被卡住的、今天要派的，三行以内 |
| CI 红灯 | `github.ci_failed` | 定位失败 commit，交给对应 worker 修，两次不成升级给人 |
| PR 合并 | `github.pr_merged` | 关对应 Item、回写任务执行状态；不自动记业务验收或结项 |
| 下轮草案 | 每周一 10:00 | 从确认版需求与未完成项拉清单给主人确认，**不自动开工** |
| PR 守夜 | `watch-pr`（按需临时开） | 一个 PR 一次，盯到可合并或需要人 |

事件类自动化依赖 GitHub 已连到 bot；只有 `gh` 登录是不够的。

## 4. 常见坑

- **写入范围重叠**：D01 负责人独占根入口、依赖、锁文件、构建配置；其他人只动自己模块。共享类型（D02）变更先通知使用方。
- **任务单状态滞后**：任务单的"状态"列不会自己更新，只在收尾时按 Item 批量回写，中途以 Item 为准。
- **"完成"的定义漂移**：worker 说完成不等于完成；`npm run check` 与 PR 合并只说明工程门禁和代码合入。业务验收、发布和线上核验要另有授权与证据。
- **并行派太多**：超过 4 个 worker 同时改同一批文件，冲突修复成本高于并行收益。
- **把草稿当确认版**：Bot 家目录里的草稿不能当开工或验收依据；以仓库 `docs/requirements/` 的确认版为准。
