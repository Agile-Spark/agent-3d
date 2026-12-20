# 企业问答 Agent 演示站

静态单页演示：一句提问如何拆成查单据与查制度，以及答案如何追溯到来源。

## 命令

包管理器：npm。

```bash
npm install
npm run dev
npm run check
npm run preview
npm run deploy
```

- `npm run lint`：ESLint，警告视为失败
- `npm run typecheck`：应用、脚本、测试
- `npm run test`：Vitest
- `npm run build`：先校验七份计划，再生成静态产物
- `npm run build:pages`：按 GitHub Pages 路径 `/agent-3d/` 生成 `dist/`
- `npm run deploy`：先执行 `check`，再构建并以 `gh-pages` 分支发布到 GitHub Pages。入口：https://agile-spark.github.io/agent-3d/

`master` 更新后，GitHub Actions 工作流 `.github/workflows/pages.yml` 会自动执行同一条 `npm run deploy`。本地发布需要当前账号对仓库有推送权限，不要把密钥写进仓库。

刷新页面会回到预设首屏，不保存业务数据。
