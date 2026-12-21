# 确认版需求

本目录存放跟仓库走的确认版需求、主人决定和验收口径。项目其他人或其他环境 clone 本仓库后，应能直接看到当前确认需求、设计、验收口径和历史结论，不必依赖任何 Bot 家目录。

项目登记见 [docs/project.json](../project.json)。迭代怎么转见 [迭代手册](../iteration-playbook.md)。

## 放哪里

| 内容 | 位置 |
| --- | --- |
| 进行中的确认版需求 | `docs/requirements/<需求短名>/` |
| 关闭后的需求 | `docs/archive/<需求短名>/` |
| 有界面时的确认稿 | 该需求目录下的 `design/`，可附 `design/README.md` |

需求短名用稳定、可读的目录名，例如 `docs/requirements/demo-share/`。关闭后整夹迁到 `docs/archive/<需求短名>/`，保留当时的确认版、决定和验收结论，不删历史。关闭后的入口见 [docs/archive/README.md](../archive/README.md)。

## 每条需求至少包含

| 文件 | 内容 |
| --- | --- |
| `requirement.md` | 确认版需求与验收标准（AC） |
| `decisions.md` | 主人已拍板的决定 |
| `acceptance.md` | 各角色结论与证据索引 |

有界面时，确认稿放在同一需求目录的 `design/`，可附 `design/README.md`。证据索引指向仓库内可公开的路径或 GitHub PR / CI 链接，不堆过程截图。

## 谁管什么

- **主 Item** 只管执行状态：进行中、待决定、外部等待、完成。
- **GitHub** 只管 PR 和 CI。
- **本目录** 是确认版需求、交付条件和验收口径的正式来源。正式需求以 `docs/requirements/` 下的确认版为准。

Bot 家目录只留草稿。主人确认后，把确认版回写到本目录，再按仓库内容开工和验收。

## 既有 MVP 基线

`docs/agent-demo-*.md`、`docs/q09*`、`docs/qa/` 等文件是既有 MVP 基线与历史记录，继续保留，不删、不改写成新需求档案。新需求走 `docs/requirements/`。

## 公开仓库约束

本仓库是公开的。不要写入密钥、Bot 消息 ID、内部派工痕迹、未脱敏日志或过程截图堆。角色用名称即可，不必绑定某台机器上的 Bot 家目录路径。
