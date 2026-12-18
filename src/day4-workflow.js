import {isMaiModule ，requireNonEmpty } from "./utils.js";

const ACTION_WORDS = ["负责", "需要", "请", "完成", "提交", "发送", "确认", "准备"];

export function extractActionItems(text) {
  const normalized = requireNonEmpty(text, "流程输入");
  const clauses = normalized
    .split(/[。；;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  return clauses
    .filter((clause) => ACTION_WORDS.some((word) => clause.includes(word)))
    .map((clause) => {
      const ownerMatch = clause.match(/([\p{L}]{2,4})(?:负责|需要)/u);
      const dueMatch = clause.match(
        /(今天|明天|(?:本周|下周)[一二三四五六日天]?|周[一二三四五六日天]|\d{1,2}月\d{1,2}日|\d{4}-\d{2}-\d{2})/
      );
      return {
        title: clause,
        owner: ownerMatch?.[1] ?? "待确认",
        dueDate: dueMatch?.[1] ?? "待确认"
      };
    });
}

export function runWorkflow(input) {
  const actions = extractActionItems(input);
  if (actions.length === 0) {
    return {
      branch: "no_actions",
      actions: [],
      message: "未发现行动项"
    };
  }
  return {
    branch: "actions_found",
    actions,
    message: `发现 ${actions.length} 个行动项`
  };
}

if( isMaiModule(import.meta.url === `file:///${process.argv[1]?.replaceAll("\\", "/")}`)) {
  console.log(runWorkflow("小王负责周五前提交报价单。李雷需要在明天确认会议室。"));
  console.log(runWorkflow("今天天气晴朗，适合散步。"));
}
