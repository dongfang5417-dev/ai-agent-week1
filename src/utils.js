export function normalizeText(value) {
  if (typeof value !== "string") {
    throw new TypeError("输入必须是字符串");
  }
  return value.trim();
}

export function requireNonEmpty(value, field = "输入") {
  const normalized = normalizeText(value);
  if (!normalized) {
    throw new Error(`${field}不能为空`);
  }
  return normalized;
}
