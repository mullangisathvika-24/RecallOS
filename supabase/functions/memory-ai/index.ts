import { createClient } from "npm:@supabase/supabase-js@2";
import { answerFromMemories, suggestCategory, type MemoryForAi } from "./ai.ts";
import { llmConfigured } from "./llm.ts";
import { retrieveMemories } from "./retrieval.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const RECALL_POOL = 500;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function toReference(m: MemoryForAi) {
  return {
    id: m.id,
    title: m.title,
    category: m.category,
    createdAt: m.created_at,
    excerpt: m.body.slice(0, 240),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

    // The caller's own token is forwarded so every database read is subject to row-level security.
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return json({ error: "Sign in to use RecallOS AI" }, 401);
    }

    const payload = await req.json().catch(() => null);
    const action = payload?.action;
    const configured = llmConfigured();

    if (action === "suggest_category") {
      const title = typeof payload.title === "string" ? payload.title.trim() : "";
      const body = typeof payload.body === "string" ? payload.body : "";
      if (!title) return json({ error: "A title is required" }, 400);
      if (!configured) return json({ configured: false, category: null });
      const category = await suggestCategory(title, body);
      return json({ configured: true, category });
    }

    if (action === "recall") {
      const question = typeof payload.question === "string" ? payload.question.trim() : "";
      if (!question || question.length > 1000) {
        return json({ error: "Ask a question of up to 1000 characters" }, 400);
      }

      const { data, error } = await supabase
        .from("memories")
        .select("id, title, body, category, created_at")
        .order("created_at", { ascending: false })
        .limit(RECALL_POOL);
      if (error) throw new Error(`Could not read your memories: ${error.message}`);

      const refs = retrieveMemories(question, (data ?? []) as MemoryForAi[], new Date());
      const references = refs.map(toReference);

      if (refs.length === 0) {
        return json({
          configured,
          answer: null,
          references,
          note: "None of your saved memories match this question.",
        });
      }
      if (!configured) {
        return json({
          configured: false,
          answer: null,
          references,
          note: "AI answers are not configured yet. The memories below are the closest matches to your question.",
        });
      }

      const answer = await answerFromMemories(question, refs);
      return json({ configured: true, answer, references, note: null });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return json({ error: message }, 500);
  }
});
