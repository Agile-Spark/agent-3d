# 企业问答 Agent 演示站

静态单页演示：一句提问如何拆成查单据与查制度，以及答案如何追溯到来源。

## 命令

包管理器：npm。

```bash
npm install
npm run dev
npm run check
npm run preview
```

- `npm run lint`：ESLint，警告视为失败
- `npm run typecheck`：应用、脚本、测试
- `npm run test`：Vitest
- `npm run build`：先校验七份计划，再生成静态产物

刷新页面会回到预设首屏，不保存业务数据。
