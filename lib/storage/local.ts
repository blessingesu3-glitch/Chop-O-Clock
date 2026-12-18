import { defaultPreferences, initialData } from '@/lib/types';
import type { AppData, DinnerDecision } from '@/lib/types';
const KEY = 'chop-oclock:v1';
export function readLocal(): AppData {
  if (typeof window === 'undefined') return initialData;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) || 'null') as Partial<AppData> | null;
    if (!raw) return initialData;
    return { onboarded: !!raw.onboarded, preferences: { ...defaultPreferences, ...raw.preferences }, decisions: Array.isArray(raw.decisions) ? raw.decisions : [], lastCheckIn: raw.lastCheckIn || null, ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : undefined };
  } catch { return initialData; }
}
export function writeLocal(data: AppData) { if (typeof window !== 'undefined') window.localStorage.setItem(KEY, JSON.stringify(data)); }
export function clearLocal() { if (typeof window !== 'undefined') window.localStorage.removeItem(KEY); }
export function mergeDecisions(a: DinnerDecision[], b: DinnerDecision[]): DinnerDecision[] {
  const byDate = new Map<string, DinnerDecision>();
  for (const d of [...a, ...b]) {
    const old = byDate.get(d.localDate);
    if (!old || d.createdAt > old.createdAt) byDate.set(d.localDate, d);
  }
  return [...byDate.values()].sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 120);
}
