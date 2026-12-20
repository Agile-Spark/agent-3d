# Q21 发布 QA / 静态包｜候选包实跑记录

- 任务：验收单 Q21。口径只执行，不改需求与验收原文。
- 候选版本：`mvp-20261220-b2975df-BMXRotNj`
- 静态包：`release/mvp-20261220-b2975df-BMXRotNj/`，干净目录 `/tmp/q21-clean-mvp-20261220-b2975df-BMXRotNj/`
- 预览：`python3 -m http.server 4177 --bind 127.0.0.1 --directory /tmp/q21-clean-mvp-20261220-b2975df-BMXRotNj`
- 环境：Orca 内置浏览器，macOS，2026-12-20
- 交接说明：[docs/d27-handover.md](../d27-handover.md)
- 总评：**通过**

## 静态资源

首屏请求均落在 `http://127.0.0.1:4177`：

- `/assets/index-BMXRotNj.js`
- `/assets/index-C1HlGh6l.css`
- IBM Plex Sans / Mono、Noto Serif SC 的 woff2

无外部业务依赖。清单内 72 个文件 HTTP 均为 200。已加载字体包括 IBM Plex Sans、IBM Plex Mono、Noto Serif SC。`localStorage` 与 `sessionStorage` 为空。

首屏只有预设问题和「首屏不显示答案」，常驻「模拟演示」。[`q21-first-screen.png`](./q21-first-screen.png)

## 六情景终态

操作：选情景 → 发送并演示 → 暂停 → 定位到该情景时长终点。S1 先到 17 秒等待，再补充 TR-042，再到 74 秒。

| 情景 | 终点 | 实际答复 |
| --- | --- | --- |
| S0 | 01:30 | TR-042 已通过；上海住宿上限 600 元；超出 50 元。[`q21-s0-end.png`](./q21-s0-end.png) |
| S1 | 等待 00:17 后补充，01:14 | 先问「请提供出差申请编号」；补充后只答 TR-042 已通过。[`q21-s1-end.png`](./q21-s1-end.png) |
| S2 | 00:33 | 只说明当前账号只能查询本人的申请。[`q21-s2-end.png`](./q21-s2-end.png) |
| S3 | 01:49 | 已通过，未找到适用的上海住宿标准，请向差旅管理员确认；无 600。[`q21-s3-end.png`](./q21-s3-end.png) |
| S4 | 01:30 | 暂时无法确认审批状态；保留 600 与 50，不说未通过。[`q21-s4-end.png`](./q21-s4-end.png) |
| S5 | 01:30 | 员工只收到正确 50 元；教学对照保留已拦截 500。[`q21-s5-end.png`](./q21-s5-end.png) |

## 刷新

在 S5 片尾刷新后回到预设首屏：时钟 00:00 / 01:30，对话无助手答复，存储仍为空。[`q21-reload-ready.png`](./q21-reload-ready.png)
