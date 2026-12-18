import { isMainModule } from "./utils.js";
function assertNumber(value, field) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${field} 必须是有限数字`);
  }
}

function calculate(expression) {
  if (typeof expression !== "string" || !expression.trim()) {
    throw new Error("expression 不能为空");
  }
  const cleaned = expression.replace(/\s+/g, "");
  const tokens = cleaned.match(/\d+(?:\.\d+)?|[()+\-*/]/g) ?? [];
  if (tokens.join("") !== cleaned) {
    throw new Error("表达式只允许数字、括号和 + - * /");
  }

  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];

  function parseFactor() {
    const token = take();
    if (token === "(") {
      const value = parseExpression();
      if (take() !== ")") throw new Error("缺少右括号");
      return value;
    }
    if (token === "-") return -parseFactor();
    if (token === undefined || !/^\d+(?:\.\d+)?$/.test(token)) {
      throw new Error("表达式格式错误");
    }
    return Number(token);
  }

  function parseTerm() {
    let value = parseFactor();
    while (peek() === "*" || peek() === "/") {
      const operator = take();
      const right = parseFactor();
      if (operator === "/" && right === 0) throw new Error("不能除以 0");
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  }

  function parseExpression() {
    let value = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const operator = take();
      const right = parseTerm();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }

  const result = parseExpression();
  if (index !== tokens.length) throw new Error("表达式格式错误");
  return result;
}

export const toolSpecs = {
  multiply: {
    description: "计算两个数字的乘积",
    parameters: { a: "number", b: "number" }
  },
  calculate: {
    description: "计算只包含数字、括号和加减乘除的算式",
    parameters: { expression: "string" }
  }
};

export function executeTool(name, args = {}) {
  try {
    if (name === "multiply") {
      assertNumber(args.a, "a");
      assertNumber(args.b, "b");
      return { ok: true, tool: name, result: args.a * args.b };
    }
    if (name === "calculate") {
      return { ok: true, tool: name, result: calculate(args.expression) };
    }
    return {
      ok: false,
      tool: name,
      error: { code: "TOOL_NOT_FOUND", message: `未知工具：${name}`, retryable: false }
    };
  } catch (error) {
    return {
      ok: false,
      tool: name,
      error: { code: "INVALID_ARGUMENT", message: error.message, retryable: false }
    };
  }
}

export function executeWithRetry(name, args, maxAttempts = 2, runner = executeTool) {
  let lastResult;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    lastResult = runner(name, args);
    if (lastResult.ok || !lastResult.error?.retryable) {
      return { ...lastResult, attempts: attempt };
    }
  }
  return { ...lastResult, attempts: maxAttempts };
}

if (isMaiModule(import.meta.url === `file:///${process.argv[1]?.replaceAll("\\", "/")}`) ){
  console.log(executeTool("multiply", { a: 60, b: 7 }));
  console.log(executeTool("calculate", { expression: "(8+2)*3" }));
  console.log(executeTool("calculate", { expression: "8/0" }));
  console.log(executeTool("deleteFiles", {}));
}
