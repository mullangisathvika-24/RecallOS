export interface ChatMessage {
  role: "system" | "user";
  content: string;
}

export function llmConfigured() {
  return Boolean(Deno.env.get("OPENAI_API_KEY"));
}

// Single provider boundary: swap this function to change the LLM vendor.
// Returns null when no provider credentials are configured, so callers can report that honestly.
export async function generateText(messages: ChatMessage[], maxTokens: number): Promise<string | null> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return null;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-4o-mini", messages, temperature: 0.2, max_tokens: maxTokens }),
  });
  if (!res.ok) {
    throw new Error(`The AI provider responded with status ${res.status}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.trim() === "") {
    throw new Error("The AI provider returned an empty answer");
  }
  return content.trim();
}
