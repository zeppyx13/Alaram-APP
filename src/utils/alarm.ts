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

/** Coerce backend targetObjects (array | JSON string | null) into a clean cocoLabel[] or null. */
export function normalizeTargetObjects(value: unknown): string[] | null {
  let source = value;
  if (typeof source === 'string') {
    try {
      source = JSON.parse(source);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(source)) return null;

  const labels = source
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);

  return labels.length > 0 ? Array.from(new Set(labels)) : null;
}

export function normalizeAlarm(raw: ApiAlarm): Alarm {
  return {
    id: raw.id,
    userId: raw.userId,
    label: raw.label,
    time: raw.time,
    targetObject: raw.targetObject ?? 'random',
    targetObjects: normalizeTargetObjects(raw.targetObjects),
    isActive: raw.isActive,
    repeatDays: parseRepeatDays(raw.repeatDays),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}
