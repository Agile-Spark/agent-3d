# 已关闭需求

本目录存放关闭后的需求档案。关闭后的需求整夹放到 `docs/archive/<需求短名>/`，保留当时的确认版、主人决定、验收结论和设计稿，不删历史。

进行中的确认版需求仍放在 [docs/requirements/](../requirements/README.md)。每条需求至少包含：

- `requirement.md`：确认版需求与验收标准
- `decisions.md`：主人决定
- `acceptance.md`：各角色结论与证据索引
- 有界面时，确认稿放 `design/`，可附 `design/README.md`

项目登记见 [docs/project.json](../project.json)。迭代怎么转见 [迭代手册](../iteration-playbook.md)。

既有 MVP 基线（`docs/agent-demo-*.md`、`docs/q09*`、`docs/qa/` 等）继续留在原处，不改写成新需求档案，也不从本目录删除。

本仓库是公开的。不要写入密钥、Bot 消息 ID、内部派工痕迹、未脱敏日志或过程截图堆。
