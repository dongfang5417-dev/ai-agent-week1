import { isMainModule,requireNonEmpty } from "./utils.js";

const SENSITIVE_ACTIONS = [
  "发送",
  "发邮件",
  "删除",
  "付款",
  "支付",
  "转账",
  "发布",
  "下单"
];

export function buildAgentLoop(goal) {
  const normalizedGoal = requireNonEmpty(goal, "目标");
  return [
    { stage: "观察", detail: `读取与“${normalizedGoal}”有关的输入和已有资料` },
    { stage: "计划", detail: "拆分任务，判断需要哪些知识或工具" },
    { stage: "行动", detail: "生成答案，或调用一个已授权的工具" },
    { stage: "检查", detail: "检查证据、格式、结果和是否触及安全边界" }
  ];
}

export function canAutoExecute(actionText) {
  const action = requireNonEmpty(actionText, "动作");
  const blockedWord = SENSITIVE_ACTIONS.find((word) => action.includes(word));
  if (blockedWord) {
    return {
      allowed: false,
      reason: `动作包含“${blockedWord}”，必须先得到人工确认`
    };
  }
  return {
    allowed: true,
    reason: "该动作位于只读或本地计算边界内"
  };
}

if (isMainmdule(import.meta.url === `file:///${process.argv[1]?.replaceAll("\\", "/")}`)) {
  console.log("智能体循环：");
  for (const step of buildAgentLoop("把会议笔记整理成行动清单")) {
    console.log(`- ${step.stage}：${step.detail}`);
  }
  console.log("\n安全边界示例：");
  console.log(canAutoExecute("读取本地笔记并提取行动项"));
  console.log(canAutoExecute("把整理结果发送邮件给客户"));
}
