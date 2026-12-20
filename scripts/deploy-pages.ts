import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PAGES_BRANCH = "gh-pages";
const PAGES_BASE = "/agent-3d/";
const root = process.cwd();
const distDir = join(root, "dist");
const indexPath = join(distDir, "index.html");

function run(command: string, args: string[], cwd: string): void {
  execFileSync(command, args, { cwd, stdio: "inherit" });
}

function runCapture(command: string, args: string[], cwd: string): string {
  return execFileSync(command, args, { cwd, encoding: "utf8" }).trim();
}

function ensureGitIdentity(cwd: string): void {
  const name = gitConfig(cwd, "user.name");
  const email = gitConfig(cwd, "user.email");
  if (name && email) {
    return;
  }
  run("git", ["config", "user.name", "github-actions[bot]"], cwd);
  run(
    "git",
    ["config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"],
    cwd,
  );
}

function gitConfig(cwd: string, key: string): string {
  try {
    return runCapture("git", ["config", "--get", key], cwd);
  } catch {
    return "";
  }
}

if (!existsSync(indexPath)) {
  console.error("未找到 dist/index.html。请先运行 npm run build:pages。");
  process.exit(1);
}

const indexHtml = readFileSync(indexPath, "utf8");
if (!indexHtml.includes(PAGES_BASE)) {
  console.error(
    `dist/index.html 未使用 ${PAGES_BASE} 资源路径。请运行 npm run build:pages，不要发布本地根路径构建。`,
  );
  process.exit(1);
}

writeFileSync(join(distDir, ".nojekyll"), "\n");

const originUrl = runCapture("git", ["remote", "get-url", "origin"], root);
const publishDir = mkdtempSync(join(tmpdir(), "agent-3d-gh-pages-"));

try {
  for (const name of readdirSync(distDir)) {
    cpSync(join(distDir, name), join(publishDir, name), { recursive: true });
  }

  run("git", ["init"], publishDir);
  run("git", ["checkout", "-b", PAGES_BRANCH], publishDir);
  ensureGitIdentity(publishDir);
  run("git", ["add", "-A"], publishDir);
  run("git", ["commit", "-m", "chore: publish GitHub Pages"], publishDir);
  run("git", ["remote", "add", "origin", originUrl], publishDir);
  run("git", ["push", "-f", "origin", `HEAD:${PAGES_BRANCH}`], publishDir);
  console.log(`已将 dist 发布到 origin/${PAGES_BRANCH}。入口：https://agile-spark.github.io/agent-3d/`);
} finally {
  rmSync(publishDir, { recursive: true, force: true });
}
