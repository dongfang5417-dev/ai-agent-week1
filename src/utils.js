import path from "node:path";
import { pathToFileURL } from "node:url";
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
export function isMainModule(moduleUrl, scriptPath = process.argv[1]) {
  if (!scriptPath) return false;
  return moduleUrl === pathToFileURL(path.resolve(scriptPath)).href;
}
