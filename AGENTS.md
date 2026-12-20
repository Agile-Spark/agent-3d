# Agent 演示站｜项目入口

使用中文沟通。适用于本项目所有 Agent。未经项目负责人确认，不得更换技术栈、放宽检查或改变架构边界。

## 开工前必读

1. 对照[开发任务](./docs/agent-demo-tasks.md)和[测试与验收任务](./docs/agent-demo-acceptance.md)，确认编号、前置、修改范围和通过条件。阅读[需求](./docs/agent-demo-mvp.md)和[架构](./docs/agent-demo-architecture.md)相关章节，评审稿仅作历史参考。
2. 开发或改动工程配置、契约、情景数据前，必须读取[前端实现规范](./.agents/rules/frontend.md)。使用 TypeScript 严格模式、React、Tailwind CSS 和 Vite，保持单一主时钟和纯函数核心。
3. 所有任务必须读取[质量检查与交付规范](./.agents/rules/quality.md)。非纯文档变更交付前必须通过 `check`（lint → typecheck → test → build），不得规避检查。纯文档检查链接、引用和一致性。未执行或失败必须如实报告。

## 协作边界

- 多步骤任务先说明简短计划与验证方式。需求不明、契约冲突或需越界修改时先确认。保持简单，只改必要文件，不做无关重构或全仓格式化，不覆盖他人修改。
- D01 负责人统一维护根入口、依赖、唯一锁文件、构建与检查配置；D02 负责人统一维护共享类型和样例。其他 Agent 如需改动，先与对应负责人协调。`core/plan`、`core/project` 各自串行修改，不按情景复制实现。
- 新增规则、Skill、脚本或工具配置前，先读 [Agent 资产管理约定](./.agents/README.md)。
