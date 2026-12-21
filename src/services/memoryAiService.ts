import { functionsAnonKey, functionsBaseUrl, supabase } from '@/lib/supabase';
import { MEMORY_CATEGORIES, type MemoryCategory, type MemoryReference } from '@/types/memory';

export interface CategorySuggestion {
  configured: boolean;
  category: MemoryCategory | null;
}

export interface RecallResult {
  configured: boolean;
  answer: string | null;
  references: MemoryReference[];
  note: string | null;
}

async function callMemoryAi<T>(payload: Record<string, unknown>): Promise<T> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('Sign in to use RecallOS AI');

  let response: Response;
  try {
    response = await fetch(`${functionsBaseUrl}/memory-ai`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: functionsAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Could not reach the RecallOS AI service. Check your connection and try again.');
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `The AI service failed (${response.status})`;
    throw new Error(message);
  }
  if (!data || typeof data !== 'object') {
    throw new Error('The AI service returned an unexpected response');
  }
  return data as T;
}

export async function suggestCategory(title: string, body: string): Promise<CategorySuggestion> {
  const result = await callMemoryAi<CategorySuggestion>({ action: 'suggest_category', title, body });
  if (result.category !== null && !MEMORY_CATEGORIES.includes(result.category)) {
    throw new Error('The AI service suggested an unknown category');
  }
  return result;
}

export async function recallMemories(question: string): Promise<RecallResult> {
  const result = await callMemoryAi<RecallResult>({ action: 'recall', question });
  if (!Array.isArray(result.references)) {
    throw new Error('The AI service returned an unexpected response');
  }
  return result;
}
