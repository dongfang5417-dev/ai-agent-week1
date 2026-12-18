import { isMainModule, requireNonEmpty } from "./utils.js";
import { readFile } from "node:fs/promises";
import { requireNonEmpty } from "./utils.js";

const KNOWLEDGE_URL = new URL("../data/knowledge-base.json", import.meta.url);

export function tokenize(text) {
  const normalized = requireNonEmpty(text, "文本")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  const tokens = new Set();

  for (const word of normalized.split(/\s+/)) {
    if (/^[a-z0-9]+$/.test(word)) {
      tokens.add(word);
      continue;
    }
    if (word.length === 1) {
      tokens.add(word);
      continue;
    }
    for (let index = 0; index < word.length - 1; index += 1) {
      tokens.add(word.slice(index, index + 2));
    }
  }
  return tokens;
}

export function retrieve(question, documents, limit = 2) {
  const queryTokens = tokenize(question);
  const ranked = documents
    .map((document) => {
      const documentTokens = tokenize(`${document.title} ${document.text}`);
      const matched = [...queryTokens].filter((token) => documentTokens.has(token));
      const score = queryTokens.size === 0 ? 0 : matched.length / queryTokens.size;
      return { document, score: Number(score.toFixed(4)), matched };
    })
    .sort((left, right) => right.score - left.score);

  return ranked.slice(0, limit);
}

export function answerWithCitations(question, documents, threshold = 0.15) {
  const matches = retrieve(question, documents, 1);
  const top = matches[0];
  if (!top || top.score < threshold) {
    return {
      sufficient: false,
      answer: "资料不足，无法根据当前知识库回答。",
      citations: [],
      score: top?.score ?? 0
    };
  }
  return {
    sufficient: true,
    answer: `根据《${top.document.title}》：${top.document.text}`,
    citations: [top.document.id],
    score: top.score
  };
}

export async function loadKnowledgeBase() {
  return JSON.parse(await readFile(KNOWLEDGE_URL, "utf8"));
}

if (isMaiModule(import.meta.url === `file:///${process.argv[1]?.replaceAll("\\", "/")}`) ){
  const documents = await loadKnowledgeBase();
  const question = "课程买了5天，学习进度10%，可以退款吗？多久到账？";
  console.log(answerWithCitations(question, documents));
  console.log(answerWithCitations("请告诉我火星明天的天气。", documents));
}
