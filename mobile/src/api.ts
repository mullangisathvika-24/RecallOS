import { Platform } from 'react-native';

export type MemorySource = 'note' | 'link' | 'voice' | 'file';
export type SearchMode = 'hybrid' | 'semantic' | 'lexical';

export interface MemoryItem {
  id: string;
  content: string;
  source: MemorySource;
  tags: string[];
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface MemoryCreatePayload {
  content: string;
  source?: MemorySource;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface MemoryUpdatePayload {
  content?: string;
  source?: MemorySource;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface MemoryRelation {
  memory_id: string;
  related_memory_id: string;
  relation_type: 'shared_tags' | 'semantic_similarity' | 'hybrid';
  score: number;
  shared_tags: string[];
}

export interface MemorySearchResult {
  memory: MemoryItem;
  score: number;
  match_type: SearchMode;
}

export interface PackedContextItem {
  citation: {
    id: string;
    source: MemorySource;
    score: number;
    match_type: SearchMode;
    created_at: string;
  };
  content: string;
  tags: string[];
  truncated: boolean;
}

export interface PackedContext {
  items: PackedContextItem[];
  formatted_text: string;
  total_chars: number;
  truncated: boolean;
}

export interface MemorySearchResponse {
  results: MemorySearchResult[];
  packed_context?: PackedContext | null;
}

export interface MemoryAskResponse {
  answer: string;
  sources: MemorySearchResult[];
}

export interface MemoryTranscribeResponse {
  text: string;
}

export interface MemoryExportResponse {
  exported_at: string;
  count: number;
  items: MemoryItem[];
}

export interface HabitDto {
  id: string;
  title: string;
  streak: number;
  last_completed_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface LessonDto {
  id: string;
  title: string;
  completed_dates: string[];
  created_at: string;
  updated_at: string;
}

export interface SyncChangesResponse {
  items: MemoryItem[];
  next_cursor: string | null;
  has_more: boolean;
}

export interface EmbeddingDrainResponse {
  processed: number;
  completed: number;
  retried: number;
  failed: number;
}

export class ApiError extends Error {
  status: number;
  retryAfter?: string;

  constructor(status: number, message: string, retryAfter?: string) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
const API_KEY = process.env.EXPO_PUBLIC_API_KEY ?? '';
const OWNER_ID = process.env.EXPO_PUBLIC_OWNER_ID ?? '';

async function request<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiError(0, 'Missing EXPO_PUBLIC_API_URL in mobile/.env');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };

  if (auth) {
    if (API_KEY) headers['X-API-Key'] = API_KEY;
    if (OWNER_ID) headers['X-Owner-Id'] = OWNER_ID;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      signal: init.signal ?? controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    throw new ApiError(0, err instanceof Error ? err.message : 'Network unreachable');
  }
  clearTimeout(timeoutId);

  if (!res.ok) {
    const retryAfter = res.headers.get('Retry-After') ?? undefined;
    if (res.status === 401) throw new ApiError(401, 'Check X-API-Key and X-Owner-Id.', retryAfter);
    if (res.status === 404) throw new ApiError(404, 'Requested item was not found.', retryAfter);
    if (res.status === 429) {
      throw new ApiError(
        429,
        retryAfter ? `Rate limited. Retry after ${retryAfter}s.` : 'Rate limited. Please wait.',
        retryAfter
      );
    }
    throw new ApiError(res.status, `Request failed (${res.status}).`, retryAfter);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  health: () => request<{ status: string }>('/health', { method: 'GET' }, false),
  listMemories: (params?: { limit?: number; offset?: number; source?: MemorySource; tags?: string[] }) => {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));
    if (params?.source) query.set('source', params.source);
    if (params?.tags) {
      for (const tag of params.tags) query.append('tags', tag);
    }
    const qs = query.toString();
    return request<MemoryItem[]>(qs ? `/memories?${qs}` : '/memories');
  },
  createMemory: (payload: MemoryCreatePayload) =>
    request<MemoryItem>('/memories', { method: 'POST', body: JSON.stringify(payload) }),
  getMemory: (id: string) => request<MemoryItem>(`/memories/${encodeURIComponent(id)}`),
  updateMemory: (id: string, payload: MemoryUpdatePayload) =>
    request<MemoryItem>(`/memories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteMemory: (id: string) =>
    request<void>(`/memories/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getRelatedMemories: (id: string) =>
    request<MemoryRelation[]>(`/memories/${encodeURIComponent(id)}/related`),
  searchMemories: (payload: {
    query: string;
    mode?: SearchMode;
    pack_context?: boolean;
    source?: MemorySource;
    tags?: string[];
    limit?: number;
  }) =>
    request<MemorySearchResponse>('/memories/search', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  askMemories: (payload: {
    query: string;
    mode?: SearchMode;
    source?: MemorySource;
    tags?: string[];
    limit?: number;
  }) =>
    request<MemoryAskResponse>('/memories/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  transcribeAudio: async (
    uri: string,
    mimeType: string,
    filename: string
  ): Promise<MemoryTranscribeResponse> => {
    if (!API_BASE_URL) {
      throw new ApiError(0, 'Missing EXPO_PUBLIC_API_URL in mobile/.env');
    }

    const formData = new FormData();
    if (Platform.OS === 'web') {
      const fileRes = await fetch(uri);
      const blob = await fileRes.blob();
      formData.append('file', blob, filename);
    } else {
      formData.append('file', {
        uri,
        type: mimeType,
        name: filename,
      } as unknown as Blob);
    }

    const headers: Record<string, string> = {};
    if (API_KEY) headers['X-API-Key'] = API_KEY;
    if (OWNER_ID) headers['X-Owner-Id'] = OWNER_ID;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    let res: Response;
    try {
      res = await fetch(`${API_BASE_URL}/memories/transcribe`, {
        method: 'POST',
        headers,
        body: formData,
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timeoutId);
      throw new ApiError(0, err instanceof Error ? err.message : 'Network unreachable');
    }
    clearTimeout(timeoutId);

    if (!res.ok) {
      const retryAfter = res.headers.get('Retry-After') ?? undefined;
      if (res.status === 401) throw new ApiError(401, 'Check X-API-Key and X-Owner-Id.', retryAfter);
      if (res.status === 413) throw new ApiError(413, 'Audio recording is too large.', retryAfter);
      if (res.status === 422) throw new ApiError(422, 'Unsupported or empty audio recording.', retryAfter);
      if (res.status === 429) {
        throw new ApiError(
          429,
          retryAfter ? `Rate limited. Retry after ${retryAfter}s.` : 'Rate limited. Please wait.',
          retryAfter
        );
      }
      throw new ApiError(res.status, `Transcription failed (${res.status}).`, retryAfter);
    }

    return (await res.json()) as MemoryTranscribeResponse;
  },
  syncChanges: (since?: string) =>
    request<SyncChangesResponse>(
      since ? `/sync/changes?since=${encodeURIComponent(since)}` : '/sync/changes'
    ),
  drainEmbeddings: () => request<EmbeddingDrainResponse>('/sync/embeddings/drain', { method: 'POST' }),
  exportMemories: (format: 'json' | 'markdown' = 'json') =>
    request<MemoryExportResponse>(`/memories/export?format=${format}`),
  listHabits: () => request<HabitDto[]>('/habits'),
  createHabit: (title: string) =>
    request<HabitDto>('/habits', { method: 'POST', body: JSON.stringify({ title }) }),
  toggleHabit: (id: string, localDate: string) =>
    request<HabitDto>(`/habits/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ local_date: localDate }),
    }),
  listLessons: () => request<LessonDto[]>('/lessons'),
  createLesson: (title: string) =>
    request<LessonDto>('/lessons', { method: 'POST', body: JSON.stringify({ title }) }),
  toggleLesson: (id: string, localDate: string) =>
    request<LessonDto>(`/lessons/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ local_date: localDate }),
    }),
};
