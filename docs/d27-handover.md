# D27 静态候选包交接说明

## 候选版本

- 候选版本号：`mvp-20261220-b2975df-BMXRotNj`
- 对应源码基线：`master@b2975df` 之上的收口工作区（分支 `chore/mvp-closeout`）
- 构建产物主文件：`assets/index-BMXRotNj.js`、`assets/index-C1HlGh6l.css`
- 包内版本旁路文件：`VERSION`
- 文件哈希清单：[candidate-manifest.sha256](./candidate-manifest.sha256)

`package.json` 仍为 `0.1.0`。本候选版本号用于区分本次静态包，不改 D01 维护的包版本字段。

本地产物目录：`release/mvp-20261220-b2975df-BMXRotNj/`（由本次 `npm run build` 的 `dist/` 复制，并写入 `VERSION`）。`dist/` 与 `release/` 不入库，也不纳入 lint；按下列步骤可复现同一构建。

## 复现构建

```bash
npm install
npm run check
```

`check` 顺序为 lint → typecheck → test → build。通过后：

```bash
mkdir -p release/mvp-20261220-b2975df-BMXRotNj
cp -R dist/. release/mvp-20261220-b2975df-BMXRotNj/
printf '%s\n' 'mvp-20261220-b2975df-BMXRotNj' > release/mvp-20261220-b2975df-BMXRotNj/VERSION
```

核对哈希：

```bash
( cd release/mvp-20261220-b2975df-BMXRotNj && find . -type f | sort | while read -r f; do shasum -a 256 "$f"; done )
```

应与 [candidate-manifest.sha256](./candidate-manifest.sha256) 一致。`index.html` 使用站点根路径 `/assets/...`，预览时必须把候选目录本身作为静态根。

## 预览

干净目录示例：

```bash
rm -rf /tmp/q21-clean-mvp-20261220-b2975df-BMXRotNj
mkdir -p /tmp/q21-clean-mvp-20261220-b2975df-BMXRotNj
cp -R release/mvp-20261220-b2975df-BMXRotNj/. /tmp/q21-clean-mvp-20261220-b2975df-BMXRotNj/
python3 -m http.server 4177 --bind 127.0.0.1 --directory /tmp/q21-clean-mvp-20261220-b2975df-BMXRotNj
```

浏览器打开 `http://127.0.0.1:4177/`。不要用开发服务器代替本候选包做 Q21、A01–A08。

也可用：

```bash
npx vite preview --host 127.0.0.1 --port 4177 --strictPort
```

此时预览的是仓库 `dist/`，须确认与候选包哈希一致。

## 部署

GitHub Pages 仍走仓库既有流程：`npm run build:pages` 与 `npm run deploy`，入口 `https://agile-spark.github.io/agent-3d/`。Pages 构建带 `/agent-3d/` 前缀，与本候选包根路径产物不是同一份文件。验收以本说明中的根路径候选包为准。

## 素材与字体

字体随站点打包，无运行时外链字体或业务接口：

- IBM Plex Sans / IBM Plex Mono（`@fontsource`）
- Noto Serif SC（`@fontsource`）

演示数据全部内置于前端包。刷新回到预设首屏，不读写 `localStorage` / `sessionStorage`。

## 检查与测试记录

| 项 | 结果 | 证据 |
| --- | --- | --- |
| `npm run check` | 通过。lint、typecheck 通过；Vitest 11 个文件、55 条测试通过；七份计划校验通过；Vite 构建成功，产物仍为 `index-BMXRotNj.js` / `index-C1HlGh6l.css` | 2026-12-20 收口末次全绿 |
| Q01–Q08 | 通过 | `tests/q01-baseline.test.ts` 至 `tests/q08-controller.test.ts` |
| Q09 | 通过 | [q09-browser-run.md](./q09-browser-run.md) |
| Q10–Q20 | 通过 | [qa/q10-q20-browser-run.md](./qa/q10-q20-browser-run.md) |
| Q21 | 通过 | [qa/q21-candidate-run.md](./qa/q21-candidate-run.md) |
| A01–A08 | 通过 | [qa/a01-a08-candidate-run.md](./qa/a01-a08-candidate-run.md) |
| A09 | 未通过 | 主人 2026-12-20 结束 MVP。试用未执行，试用表保持空白，不能代看、不能代填。候选版本仍为 `mvp-20261220-b2975df-BMXRotNj` |
| A10 | 按主人决定结束需求 | 记录主人 2026-12-20 结束并归档的决定。试用未闭环，不填试用全过，不记为「AC 7/7 且试用全过」的通过。口径见 [agent-demo-acceptance.md](./agent-demo-acceptance.md) |

## 已知问题

- D03 分镜稿已由主人于 2026-12-20 评审通过。评审人：主人；结论：通过。见 [agent-demo-storyboard.md](./agent-demo-storyboard.md)。
- `src/ui/SceneLens.tsx` 仍保留，应用入口使用 `GraphPanel` / `NodeInterior`。
- A09 保持未通过：主人已于 2026-12-20 结束 MVP，试用未执行，试用表保持空白。开发执行人不能代找真人、代填试用表。A10 记录主人同日结束并归档的决定；试用未闭环，不把 A10 写成试用通过或整体验收通过。候选版本仍为 `mvp-20261220-b2975df-BMXRotNj`。
- 减少动效验收使用系统或浏览器的 `prefers-reduced-motion`。
