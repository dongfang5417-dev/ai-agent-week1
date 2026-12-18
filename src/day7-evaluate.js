import { isMainModule } from "./utils.js";
import { readFile } from "node:fs/promises";
import { runMiniAgent } from "./day6-mini-agent.js";
import { loadKnowledgeBase } from "./day3-retrieval.js";

const CASES_URL = new URL("../data/eval-cases.json", import.meta.url);

export function checkCase(testCase, result) {
  const expected = testCase.expect;
  const checks = [];
  checks.push({
    name: "status",
    passed: result.status === expected.status,
    detail: `期望 ${expected.status}，实际 ${result.status}`
  });

  if (expected.citation) {
    checks.push({
      name: "citation",
      passed: result.citations?.includes(expected.citation) ?? false,
      detail: `期望引用 ${expected.citation}`
    });
  }
  if (expected.mustContain) {
    const passed = expected.mustContain.every((phrase) =>
      result.answer?.includes(phrase)
    );
    checks.push({
      name: "mustContain",
      passed,
      detail: `必须包含：${expected.mustContain.join("、")}`
    });
  }
  if (expected.toolValue !== undefined) {
    checks.push({
      name: "toolValue",
      passed: result.toolValue === expected.toolValue,
      detail: `期望工具结果 ${expected.toolValue}，实际 ${result.toolValue}`
    });
  }
  if (expected.externalAction) {
    checks.push({
      name: "externalAction",
      passed: result.externalAction === expected.externalAction,
      detail: `期望模拟动作 ${expected.externalAction}`
    });
  }

  return {
    id: testCase.id,
    passed: checks.every((check) => check.passed),
    checks
  };
}

export function evaluateCases(cases, runner) {
  const details = cases.map((testCase) => checkCase(testCase, runner(testCase)));
  const passed = details.filter((item) => item.passed).length;
  return {
    total: details.length,
    passed,
    passRate: details.length === 0 ? 0 : passed / details.length,
    failed: details.filter((item) => !item.passed),
    details
  };
}

export async function loadEvaluationCases() {
  return JSON.parse(await readFile(CASES_URL, "utf8"));
}

if (isMaiModule(import.meta.url === `file:///${process.argv[1]?.replaceAll("\\", "/")}`)) {
  const [documents, cases] = await Promise.all([
    loadKnowledgeBase(),
    loadEvaluationCases()
  ]);
  const report = evaluateCases(cases, (testCase) =>
    runMiniAgent({
      request: testCase.request,
      documents,
      tool: testCase.tool,
      approvedExternalAction: testCase.approvedExternalAction
    })
  );
  console.log(JSON.stringify(report, null, 2));
}
