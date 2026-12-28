import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import {
  api,
  ApiError,
  HabitDto,
  LessonDto,
  MemoryCreatePayload,
  MemoryItem,
  MemoryUpdatePayload,
} from '@/api';
import { getStoredValue, removeStoredValue, setStoredValue } from '@/storage';

export interface UserProfile {
  name: string;
  email: string;
  initials: string;
}

export interface HabitItem {
  id: string;
  title: string;
  completedToday: boolean;
  streak: number;
}

export interface LessonActivity {
  id: string;
  title: string;
  days: boolean[]; // 7 booleans: M T W T F S S
  streak: number;
}

export interface PendingCapture {
  id: string;
  payload: MemoryCreatePayload;
  createdAt: string;
  lastError: string;
}

const STORAGE_KEYS = {
  user: 'recallos_user',
  memories: 'recallos_cached_memories',
  habits: 'recallos_habits',
  lessons: 'recallos_lessons',
  starred: 'recallos_starred_ids',
  pendingCaptures: 'recallos_pending_captures',
} as const;

export function formatLocalDate(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getCurrentWeekDates(reference: Date = new Date()): string[] {
  const mondayOffset = (reference.getDay() + 6) % 7;
  const monday = new Date(reference);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(reference.getDate() - mondayOffset);
  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    return formatLocalDate(d);
  });
}

function mapHabitDto(dto: HabitDto, todayStr: string): HabitItem {
  return {
    id: dto.id,
    title: dto.title,
    completedToday: dto.last_completed_date === todayStr,
    streak: dto.streak,
  };
}

function mapLessonDto(dto: LessonDto, weekDates: string[]): LessonActivity {
  const dateSet = new Set(dto.completed_dates);
  const days = weekDates.map((d) => dateSet.has(d));
  return {
    id: dto.id,
    title: dto.title,
    days,
    streak: days.filter(Boolean).length,
  };
}

const DEFAULT_HABITS: HabitItem[] = [
  { id: 'hab_1', title: 'Morning reading notes', completedToday: true, streak: 14 },
  { id: 'hab_2', title: 'Spaced repetition queue', completedToday: true, streak: 12 },
  { id: 'hab_3', title: '45m deep work block', completedToday: true, streak: 6 },
  { id: 'hab_4', title: 'Evening index review', completedToday: false, streak: 4 },
];

const DEFAULT_LESSONS: LessonActivity[] = [
  { id: 'les_1', title: 'DSA Practice', days: [true, true, true, true, true, false, false], streak: 12 },
  { id: 'les_2', title: 'System Design', days: [true, true, true, true, false, false, false], streak: 8 },
  { id: 'les_3', title: 'Cloud Lab', days: [true, false, true, false, true, false, false], streak: 4 },
  { id: 'les_4', title: 'GATE Revision', days: [true, true, false, false, true, false, false], streak: 3 },
];

function getTodayLessonIndex(): number {
  return (new Date().getDay() + 6) % 7;
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RO';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface AppContextValue {
  hydrated: boolean;
  user: UserProfile | null;
  isOffline: boolean;
  memories: MemoryItem[];
  memoriesLoading: boolean;
  memoriesError: string | null;
  starredIds: string[];
  pendingCaptures: PendingCapture[];
  habits: HabitItem[];
  lessons: LessonActivity[];
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshMemories: () => Promise<boolean>;
  addMemory: (payload: MemoryCreatePayload) => Promise<MemoryItem>;
  queuePendingCapture: (payload: MemoryCreatePayload, lastError: string) => void;
  retryPendingCaptures: () => Promise<number>;
  discardPendingCapture: (id: string) => void;
  editMemory: (id: string, payload: MemoryUpdatePayload) => Promise<MemoryItem>;
  removeMemory: (id: string) => Promise<void>;
  toggleStar: (id: string) => void;
  toggleHabit: (id: string) => void;
  addHabit: (title: string) => void;
  toggleLessonDay: (activityId: string, dayIndex: number) => void;
  addLessonActivity: (title: string) => void;
  setOfflineBypass: (bypass: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [memoriesLoading, setMemoriesLoading] = useState(false);
  const [memoriesError, setMemoriesError] = useState<string | null>(null);
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [pendingCaptures, setPendingCaptures] = useState<PendingCapture[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>(DEFAULT_HABITS);
  const [lessons, setLessons] = useState<LessonActivity[]>(DEFAULT_LESSONS);

  useEffect(() => {
    let active = true;
    (async () => {
      const [rawUser, rawMemories, rawHabits, rawLessons, rawStarred, rawPending] = await Promise.all([
        getStoredValue(STORAGE_KEYS.user),
        getStoredValue(STORAGE_KEYS.memories),
        getStoredValue(STORAGE_KEYS.habits),
        getStoredValue(STORAGE_KEYS.lessons),
        getStoredValue(STORAGE_KEYS.starred),
        getStoredValue(STORAGE_KEYS.pendingCaptures),
      ]);

      if (!active) return;

      if (rawUser) {
        try {
          setUser(JSON.parse(rawUser) as UserProfile);
        } catch {
          // ignore malformed stored user
        }
      }
      if (rawMemories) {
        try {
          setMemories(JSON.parse(rawMemories) as MemoryItem[]);
        } catch {
          // ignore malformed cache
        }
      }
      if (rawHabits) {
        try {
          setHabits(JSON.parse(rawHabits) as HabitItem[]);
        } catch {
          // keep defaults
        }
      }
      if (rawLessons) {
        try {
          setLessons(JSON.parse(rawLessons) as LessonActivity[]);
        } catch {
          // keep defaults
        }
      }
      if (rawStarred) {
        try {
          setStarredIds(JSON.parse(rawStarred) as string[]);
        } catch {
          // keep empty
        }
      }
      if (rawPending) {
        try {
          setPendingCaptures(JSON.parse(rawPending) as PendingCapture[]);
        } catch {
          // keep empty
        }
      }
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const refreshMemories = useCallback(async (): Promise<boolean> => {
    setMemoriesLoading(true);
    setMemoriesError(null);
    try {
      const list = await api.listMemories({ limit: 50 });
      setMemories(list);
      setIsOffline(false);
      await setStoredValue(STORAGE_KEYS.memories, JSON.stringify(list));

      // Best-effort sync for habits & lessons using explicit YYYY-MM-DD local dates
      const todayStr = formatLocalDate();
      const weekDates = getCurrentWeekDates();
      const [remoteHabits, remoteLessons] = await Promise.all([
        api.listHabits().catch(() => null),
        api.listLessons().catch(() => null),
      ]);
      if (remoteHabits && remoteHabits.length > 0) {
        const mappedHabits = remoteHabits.map((h) => mapHabitDto(h, todayStr));
        setHabits(mappedHabits);
        void setStoredValue(STORAGE_KEYS.habits, JSON.stringify(mappedHabits));
      }
      if (remoteLessons && remoteLessons.length > 0) {
        const mappedLessons = remoteLessons.map((l) => mapLessonDto(l, weekDates));
        setLessons(mappedLessons);
        void setStoredValue(STORAGE_KEYS.lessons, JSON.stringify(mappedLessons));
      }

      setMemoriesLoading(false);
      return true;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to reach RecallOS backend.';
      setMemoriesError(message);
      if (err instanceof ApiError && err.status === 0) {
        setIsOffline(true);
      }
      setMemoriesLoading(false);
      return false;
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || password.length < 4) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    const localName = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ');
    const displayName = localName
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ');
    const profile: UserProfile = {
      name: displayName || 'RecallOS User',
      email: cleanEmail,
      initials: computeInitials(displayName || cleanEmail),
    };
    setUser(profile);
    await setStoredValue(STORAGE_KEYS.user, JSON.stringify(profile));
    return { ok: true };
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) return { ok: false, error: 'Name is required.' };
    if (!cleanEmail || !cleanEmail.includes('@')) return { ok: false, error: 'Valid email is required.' };
    if (password.length < 10 || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      return { ok: false, error: 'Password must meet all requirements.' };
    }
    const profile: UserProfile = {
      name: cleanName,
      email: cleanEmail,
      initials: computeInitials(cleanName),
    };
    setUser(profile);
    await setStoredValue(STORAGE_KEYS.user, JSON.stringify(profile));
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    setUser(null);
    await removeStoredValue(STORAGE_KEYS.user);
  }, []);

  const addMemory = useCallback(
    async (payload: MemoryCreatePayload): Promise<MemoryItem> => {
      const created = await api.createMemory(payload);
      setMemories((prev) => {
        const next = [created, ...prev];
        void setStoredValue(STORAGE_KEYS.memories, JSON.stringify(next));
        return next;
      });
      setIsOffline(false);
      return created;
    },
    []
  );

  const editMemory = useCallback(async (id: string, payload: MemoryUpdatePayload) => {
    const updated = await api.updateMemory(id, payload);
    setMemories((prev) => {
      const next = prev.map((m) => (m.id === id ? updated : m));
      void setStoredValue(STORAGE_KEYS.memories, JSON.stringify(next));
      return next;
    });
    return updated;
  }, []);

  const removeMemory = useCallback(async (id: string) => {
    await api.deleteMemory(id);
    setMemories((prev) => {
      const next = prev.filter((m) => m.id !== id);
      void setStoredValue(STORAGE_KEYS.memories, JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleStar = useCallback((id: string) => {
    setStarredIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      void setStoredValue(STORAGE_KEYS.starred, JSON.stringify(next));
      return next;
    });
  }, []);

  const queuePendingCapture = useCallback((payload: MemoryCreatePayload, lastError: string) => {
    setPendingCaptures((prev) => {
      const next: PendingCapture[] = [
        {
          id: `pend_${Date.now()}`,
          payload,
          createdAt: new Date().toISOString(),
          lastError,
        },
        ...prev,
      ];
      void setStoredValue(STORAGE_KEYS.pendingCaptures, JSON.stringify(next));
      return next;
    });
  }, []);

  const discardPendingCapture = useCallback((id: string) => {
    setPendingCaptures((prev) => {
      const next = prev.filter((item) => item.id !== id);
      void setStoredValue(STORAGE_KEYS.pendingCaptures, JSON.stringify(next));
      return next;
    });
  }, []);

  const retryPendingCaptures = useCallback(async (): Promise<number> => {
    let flushed = 0;
    const remaining: PendingCapture[] = [];
    for (const item of pendingCaptures) {
      try {
        const created = await api.createMemory(item.payload);
        flushed += 1;
        setMemories((prev) => {
          const next = [created, ...prev];
          void setStoredValue(STORAGE_KEYS.memories, JSON.stringify(next));
          return next;
        });
      } catch (err) {
        remaining.push({
          ...item,
          lastError: err instanceof ApiError ? err.message : 'Retry failed.',
        });
      }
    }
    setPendingCaptures(remaining);
    await setStoredValue(STORAGE_KEYS.pendingCaptures, JSON.stringify(remaining));
    if (flushed > 0) setIsOffline(false);
    return flushed;
  }, [pendingCaptures]);

  const toggleHabit = useCallback((id: string) => {
    const todayStr = formatLocalDate();
    setHabits((prev) => {
      const next = prev.map((h) => {
        if (h.id !== id) return h;
        const completedToday = !h.completedToday;
        return {
          ...h,
          completedToday,
          streak: completedToday ? h.streak + 1 : Math.max(0, h.streak - 1),
        };
      });
      void setStoredValue(STORAGE_KEYS.habits, JSON.stringify(next));
      return next;
    });
    void api.toggleHabit(id, todayStr).catch(() => undefined);
  }, []);

  const addHabit = useCallback((title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const tempId = `hab_${Date.now()}`;
    setHabits((prev) => {
      const next: HabitItem[] = [
        ...prev,
        { id: tempId, title: trimmed, completedToday: false, streak: 0 },
      ];
      void setStoredValue(STORAGE_KEYS.habits, JSON.stringify(next));
      return next;
    });
    void api
      .createHabit(trimmed)
      .then((created) => {
        setHabits((prev) => {
          const next = prev.map((h) =>
            h.id === tempId ? mapHabitDto(created, formatLocalDate()) : h
          );
          void setStoredValue(STORAGE_KEYS.habits, JSON.stringify(next));
          return next;
        });
      })
      .catch(() => undefined);
  }, []);

  const toggleLessonDay = useCallback((activityId: string, dayIndex: number) => {
    if (dayIndex !== getTodayLessonIndex()) return;
    const todayStr = formatLocalDate();
    setLessons((prev) => {
      const next = prev.map((act) => {
        if (act.id !== activityId) return act;
        const days = act.days.map((d, idx) => (idx === dayIndex ? !d : d));
        const count = days.filter(Boolean).length;
        return { ...act, days, streak: count };
      });
      void setStoredValue(STORAGE_KEYS.lessons, JSON.stringify(next));
      return next;
    });
    void api.toggleLesson(activityId, todayStr).catch(() => undefined);
  }, []);

  const addLessonActivity = useCallback((title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const tempId = `les_${Date.now()}`;
    setLessons((prev) => {
      const next: LessonActivity[] = [
        ...prev,
        {
          id: tempId,
          title: trimmed,
          days: [false, false, false, false, false, false, false],
          streak: 0,
        },
      ];
      void setStoredValue(STORAGE_KEYS.lessons, JSON.stringify(next));
      return next;
    });
    void api
      .createLesson(trimmed)
      .then((created) => {
        setLessons((prev) => {
          const next = prev.map((l) =>
            l.id === tempId ? mapLessonDto(created, getCurrentWeekDates()) : l
          );
          void setStoredValue(STORAGE_KEYS.lessons, JSON.stringify(next));
          return next;
        });
      })
      .catch(() => undefined);
  }, []);

  const setOfflineBypass = useCallback((bypass: boolean) => {
    setIsOffline(bypass);
  }, []);

  return (
    <AppContext.Provider
      value={{
        hydrated,
        user,
        isOffline,
        memories,
        memoriesLoading,
        memoriesError,
        starredIds,
        pendingCaptures,
        habits,
        lessons,
        signIn,
        signUp,
        signOut,
        refreshMemories,
        addMemory,
        queuePendingCapture,
        retryPendingCaptures,
        discardPendingCapture,
        editMemory,
        removeMemory,
        toggleStar,
        toggleHabit,
        addHabit,
        toggleLessonDay,
        addLessonActivity,
        setOfflineBypass,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
