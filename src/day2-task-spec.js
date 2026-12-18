import { isMainModule, requireNonEmpty } from "./utils.js";

export function buildTaskPrompt({
  role = "严谨的学习助理",
  goal,
  source,
  constraints = ["不得编造资料中没有的信息"],
  outputSchema = '{"actionItems":[{"title":"","owner":"","dueDate":"","confidence":0,"citations":[]}]}',
  stopCondition = "资料不足时停止猜测并说明缺少什么"
}) {
  return [
    `角色：${requireNonEmpty(role, "角色")}`,
    `目标：${requireNonEmpty(goal, "目标")}`,
    `输入材料：\n${requireNonEmpty(source, "输入材料")}`,
    `约束：\n${constraints.map((item) => `- ${item}`).join("\n")}`,
    `输出 JSON 格式：\n${outputSchema}`,
    `结束条件：${requireNonEmpty(stopCondition, "结束条件")}`
  ].join("\n\n");
}

export function validateStructuredOutput(output) {
  const errors = [];
  if (!output || typeof output !== "object" || Array.isArray(output)) {
    return { valid: false, errors: ["输出必须是 JSON 对象"] };
  }
  if (!Array.isArray(output.actionItems)) {
    errors.push("actionItems 必须是数组");
    return { valid: false, errors };
  }

  output.actionItems.forEach((item, index) => {
    const prefix = `actionItems[${index}]`;
    for (const field of ["title", "owner", "dueDate"]) {
      if (typeof item?.[field] !== "string" || !item[field].trim()) {
        errors.push(`${prefix}.${field} 必须是非空字符串`);
      }
    }
    if (
      typeof item?.confidence !== "number" ||
      item.confidence < 0 ||
      item.confidence > 1
    ) {
      errors.push(`${prefix}.confidence 必须在 0 到 1 之间`);
    }
    if (!Array.isArray(item?.citations) || item.citations.length === 0) {
      errors.push(`${prefix}.citations 必须至少包含一个来源`);
    }
  });

  return { valid: errors.length === 0, errors };
}

if( isMaiModule(import.meta.url === `file:///${process.argv[1]?.replaceAll("\\", "/")}`)) {
  const prompt = buildTaskPrompt({
    goal: "从会议笔记中提取行动项",
    source: "小王负责周五前提交报价单。李雷需要在明天确认会议室。"
  });
  console.log(prompt);
  console.log("\n合法输出检查：");
  console.log(
    validateStructuredOutput({
      actionItems: [
        {
          title: "提交报价单",
          owner: "小王",
          dueDate: "周五",
          confidence: 0.95,
          citations: ["notes-1"]
        }
      ]
    })
  );
}
