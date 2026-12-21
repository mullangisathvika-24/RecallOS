import { generateText } from "./llm.ts";

export const CATEGORIES = ["Learning", "Decisions", "Projects", "Experiences", "Goals", "Personal", "Other"];

export interface MemoryForAi {
  id: string;
  title: string;
  body: string;
  category: string;
  created_at: string;
}

export async function suggestCategory(title: string, body: string): Promise<string | null> {
  const answer = await generateText(
    [
      {
        role: "system",
        content:
          `Classify the user's personal memory into exactly one category from this list: ${CATEGORIES.join(", ")}. ` +
          "Learning = knowledge gained. Decisions = choices made and reasoning. Projects = work and build efforts. " +
          "Experiences = events and things lived through. Goals = intentions and targets. Personal = private personal facts. " +
          "Other = anything else. Reply with only the category name.",
      },
      { role: "user", content: `Title: ${title}\n\n${body.slice(0, 2000)}` },
    ],
    10,
  );
  if (answer === null) return null;
  const letters = answer.replace(/[^a-z]/gi, "").toLowerCase();
  return CATEGORIES.find((c) => c.toLowerCase() === letters) ?? "Other";
}

export async function answerFromMemories(question: string, memories: MemoryForAi[]): Promise<string | null> {
  const context = memories
    .map((m, i) => {
      const date = new Date(m.created_at).toISOString().slice(0, 10);
      return `[${i + 1}] Title: ${m.title}\nDate: ${date}\nCategory: ${m.category}\nContent: ${m.body.slice(0, 1200)}`;
    })
    .join("\n\n");
  return generateText(
    [
      {
        role: "system",
        content:
          "You are RecallOS, a personal memory assistant. Answer the user's question using ONLY the numbered memories provided. " +
          "Cite the memories you rely on with their numbers, like [1]. If the memories do not contain the answer, say clearly that " +
          "the information is not in their saved memories. Never invent facts, dates or experiences. Keep the answer concise and plain.",
      },
      { role: "user", content: `Memories:\n${context}\n\nQuestion: ${question}` },
    ],
    600,
  );
}
