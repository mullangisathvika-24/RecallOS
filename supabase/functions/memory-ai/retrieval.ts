import type { MemoryForAi } from "./ai.ts";

const RECALL_LIMIT = 8;
const STOPWORDS = new Set([
  "the", "and", "for", "with", "what", "did", "was", "were", "are", "that", "this", "about",
  "from", "have", "had", "they", "them", "your", "you", "my", "me", "i", "a", "an", "of", "to",
  "in", "on", "at", "is", "it", "be", "by", "or", "as", "do", "does", "how", "when", "which",
  "who", "any", "all", "some", "there", "their", "earlier", "previous", "last", "month", "week",
  "year", "ago", "tell", "show", "list", "give", "find",
]);

function stem(word: string) {
  return word.replace(/(ing|ed|ies|es|s|ly|ion|ment)$/, "");
}

function tokenize(text: string) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((w) => w.length > 2 && !STOPWORDS.has(w))
    .map(stem);
}

export function timeWindow(question: string, now: Date): { start: number; end: number } | null {
  const q = question.toLowerCase();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  if (/last week|past week/.test(q)) return { start: now.getTime() - 7 * 86400000, end: now.getTime() + 1 };
  if (/this month/.test(q)) return { start: Date.UTC(year, month, 1), end: now.getTime() + 1 };
  if (/last month|past month/.test(q)) return { start: Date.UTC(year, month - 1, 1), end: Date.UTC(year, month, 1) };
  if (/this year/.test(q)) return { start: Date.UTC(year, 0, 1), end: now.getTime() + 1 };
  if (/last year/.test(q)) return { start: Date.UTC(year - 1, 0, 1), end: Date.UTC(year, 0, 1) };
  return null;
}

// Keyword retrieval over the caller's own memories. Rows arrive already scoped by row-level security.
export function retrieveMemories(question: string, memories: MemoryForAi[], now: Date): MemoryForAi[] {
  const window = timeWindow(question, now);
  const pool = window
    ? memories.filter((m) => {
        const t = new Date(m.created_at).getTime();
        return t >= window.start && t < window.end;
      })
    : memories;

  const terms = new Set(tokenize(question));
  if (terms.size === 0) return window ? pool.slice(0, RECALL_LIMIT) : [];

  return pool
    .map((m) => {
      const titleTerms = tokenize(m.title);
      const bodyTerms = tokenize(m.body);
      const categoryTerms = tokenize(m.category);
      let score = 0;
      for (const t of terms) {
        score += titleTerms.filter((w) => w === t).length * 3;
        score += categoryTerms.filter((w) => w === t).length * 2;
        score += bodyTerms.filter((w) => w === t).length;
      }
      return { m, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.m.created_at.localeCompare(a.m.created_at))
    .slice(0, RECALL_LIMIT)
    .map((x) => x.m);
}
