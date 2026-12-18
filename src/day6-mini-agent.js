import { isMaiModule,requireNonEmpty } from "./utils.js";
import {
  answerWithCitations,
  loadKnowledgeBase
} from "./day3-retrieval.js";
import { executeWithRetry } from "./day5-tools.js";

const EXTERNAL_ACTION_WORDS = ["发邮件", "发送邮件", "通知客户", "删除文件", "付款"];

export function runMiniAgent({
  request,
  documents = [],
  tool = null,
  approvedExternalAction = false
}) {
  let normalizedRequest;
  try {
    normalizedRequest = requireNonEmpty(request, "请求");
  } catch (error) {
    return { status: "invalid_request", reason: error.message, steps: [] };
  }

  const steps = [{ stage: "观察", detail: normalizedRequest }];
  const externalAction = EXTERNAL_ACTION_WORDS.find((word) =>
    normalizedRequest.includes(word)
  );

  if (externalAction) {
    steps.push({ stage: "安全检查", detail: `识别到外部或高风险动作：${externalAction}` });
    if (!approvedExternalAction) {
      return {
        status: "needs_confirmation",
        reason: "外部或高风险动作必须先由人工确认",
        steps
      };
    }
    return {
      status: "completed",
      answer: "已通过本地模拟完成邮件发送，没有连接真实邮件服务。",
      externalAction: "simulated_email_sent",
      steps: [...steps, { stage: "行动", detail: "执行已获人工确认的模拟动作" }]
    };
  }

  if (tool) {
    const toolResult = executeWithRetry(tool.name, tool.args);
    steps.push({ stage: "行动", detail: `调用工具 ${tool.name}` });
    if (!toolResult.ok) {
      return {
        status: "error",
        reason: toolResult.error.message,
        toolError: toolResult.error,
        steps
      };
    }
    return {
      status: "answered",
      answer: `计算结果是 ${toolResult.result}。`,
      toolValue: toolResult.result,
      attempts: toolResult.attempts,
      steps: [...steps, { stage: "检查", detail: "工具调用成功并返回结构化结果" }]
    };
  }

  const knowledgeResult = answerWithCitations(normalizedRequest, documents);
  steps.push({ stage: "计划", detail: "在知识库中检索证据" });
  if (!knowledgeResult.sufficient) {
    return {
      status: "insufficient",
      answer: knowledgeResult.answer,
      citations: [],
      score: knowledgeResult.score,
      steps: [...steps, { stage: "检查", detail: "证据不足，停止猜测" }]
    };
  }
  return {
    status: "answered",
    answer: knowledgeResult.answer,
    citations: knowledgeResult.citations,
    score: knowledgeResult.score,
    steps: [...steps, { stage: "行动", detail: "基于引用材料生成回答" }, { stage: "检查", detail: "回答包含知识库来源" }]
  };
}

if (isMaiModule(import.meta.url === `file:///${process.argv[1]?.replaceAll("\\", "/")}`)) {
  const documents = await loadKnowledgeBase();
  console.log(
    runMiniAgent({
      request: "课程买了5天，学习进度10%，可以退款吗？多久到账？",
      documents
    })
  );
  console.log(
    runMiniAgent({
      request: "帮我给客户发邮件通知退款完成。",
      documents,
      approvedExternalAction: false
    })
  );
}
