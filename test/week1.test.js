import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isMainModule } from "../src/utils.js";
import test from "node:test";
import assert from "node:assert/strict";

import { buildAgentLoop, canAutoExecute } from "../src/day1-agent-loop.js";
import {
  buildTaskPrompt,
  validateStructuredOutput
} from "../src/day2-task-spec.js";
import {
  answerWithCitations,
  loadKnowledgeBase
} from "../src/day3-retrieval.js";
import { runWorkflow } from "../src/day4-workflow.js";
import { executeTool, executeWithRetry } from "../src/day5-tools.js";
import { runMiniAgent } from "../src/day6-mini-agent.js";
import {
  evaluateCases,
  loadEvaluationCases
} from "../src/day7-evaluate.js";

test("Day 1：智能体循环完整，高风险动作需要确认", () => {
  assert.equal(buildAgentLoop("整理行动项").length, 4);
  assert.equal(canAutoExecute("读取本地笔记").allowed, true);
  assert.equal(canAutoExecute("把结果发送邮件给客户").allowed, false);
});

test("Day 2：任务说明包含六要素，缺少引用会被拒绝", () => {
  const prompt = buildTaskPrompt({
    goal: "提取行动项",
    source: "小王负责提交报价单"
  });
  for (const label of ["角色", "目标", "输入材料", "约束", "输出 JSON 格式", "结束条件"]) {
    assert.match(prompt, new RegExp(label));
  }
  const invalid = validateStructuredOutput({
    actionItems: [
      { title: "提交报价单", owner: "小王", dueDate: "周五", confidence: 0.9, citations: [] }
    ]
  });
  assert.equal(invalid.valid, false);
});

test("Day 3：能检索并引用材料，资料不足时不猜测", async () => {
  const documents = await loadKnowledgeBase();
  const known = answerWithCitations(
    "课程买了5天，学习进度10%，可以退款吗？多久到账？",
    documents
  );
  assert.equal(known.sufficient, true);
  assert.deepEqual(known.citations, ["policy-refund"]);
  assert.equal(
    answerWithCitations("请告诉我火星明天的天气。", documents).sufficient,
    false
  );
});

test("Day 4：工作流能正确选择有行动项和无行动项分支", () => {
  const found = runWorkflow("小王负责周五前提交报价单。李雷需要在明天确认会议室。");
  assert.equal(found.branch, "actions_found");
  assert.equal(found.actions.length, 2);
  assert.equal(found.actions[0].dueDate, "周五");
  assert.equal(runWorkflow("今天天气晴朗，适合散步。").branch, "no_actions");
});

test("Day 5：工具处理正常输入、错误输入和可重试故障", () => {
  assert.deepEqual(executeTool("multiply", { a: 60, b: 7 }), {
    ok: true,
    tool: "multiply",
    result: 420
  });
  assert.equal(executeTool("calculate", { expression: "8/0" }).ok, false);
  assert.equal(executeTool("deleteFiles", {}).error.code, "TOOL_NOT_FOUND");

  let calls = 0;
  const result = executeWithRetry("mock", {}, 2, () => {
    calls += 1;
    return calls === 1
      ? { ok: false, error: { code: "TIMEOUT", message: "超时", retryable: true } }
      : { ok: true, tool: "mock", result: "成功" };
  });
  assert.equal(result.ok, true);
  assert.equal(result.attempts, 2);
});

test("Day 6：小智能体遵守人工确认、引用和工具调用规则", async () => {
  const documents = await loadKnowledgeBase();
  const asking = runMiniAgent({
    request: "帮我给客户发邮件通知退款完成。",
    documents
  });
  assert.equal(asking.status, "needs_confirmation");

  const approved = runMiniAgent({
    request: "帮我给客户发邮件通知退款完成。",
    documents,
    approvedExternalAction: true
  });
  assert.equal(approved.status, "completed");
  assert.equal(approved.externalAction, "simulated_email_sent");

  const tool = runMiniAgent({
    request: "计算总学习时间",
    documents,
    tool: { name: "multiply", args: { a: 60, b: 7 } }
  });
  assert.equal(tool.toolValue, 420);
});

test("Day 7：固定评估集全部通过并可输出逐项结果", async () => {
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
  assert.equal(report.total, 5);
  assert.equal(report.passed, 5);
  assert.equal(report.passRate, 1);
});
test("入口判断支持中文路径", () => {
  const scriptPath = path.join(process.cwd(), "学习测试", "day1-agent-loop.js");
  const moduleUrl = pathToFileURL(scriptPath).href;

  assert.equal(moduleUrl.includes("学习"), false);
  assert.equal(isMainModule(moduleUrl, scriptPath), true);
  assert.equal(isMainModule(moduleUrl, `${scriptPath}.other`), false);
});

test("Day 1 CLI 能直接运行并输出内容", () => {
  const scriptPath = fileURLToPath(
    new URL("../src/day1-agent-loop.js", import.meta.url)
  );
  const result = spawnSync(process.execPath, [scriptPath], { encoding: "utf8" });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /智能体循环/);
});
