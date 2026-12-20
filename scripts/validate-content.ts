import { validateAll } from "../src/core/validate/index.ts";

const issues = validateAll();
if (issues.length > 0) {
  for (const issue of issues) {
    console.error(`[${issue.scenarioId} ${issue.stepId}] ${issue.message}`);
  }
  process.exit(1);
}

console.log("内容与计划校验通过：S0–S5 及 S1 补充前后共七份计划。");
