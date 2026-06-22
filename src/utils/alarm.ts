import type { Alarm } from '@/types/alarm';
import type { ApiAlarm } from '@/types/api';

/** Normalize backend repeatDays (JSON string | array | null) into number[]. */
export function parseRepeatDays(value: string | number[] | null | undefined): number[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter((n) => typeof n === 'number');
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

/** Backend accepts arrays directly, so this is an identity passthrough for now. */
export function serializeRepeatDays(days: number[]): number[] {
  return days;
}

export function normalizeAlarm(raw: ApiAlarm): Alarm {
  return {
    id: raw.id,
    userId: raw.userId,
    label: raw.label,
    time: raw.time,
    targetObject: raw.targetObject ?? 'random',
    isActive: raw.isActive,
    repeatDays: parseRepeatDays(raw.repeatDays),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}
