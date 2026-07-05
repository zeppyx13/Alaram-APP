import type { Alarm, AlarmSoundKey, DifficultyLevel } from '@/types/alarm';
import type { ApiAlarm } from '@/types/api';

export function normalizeSoundKey(value: unknown): AlarmSoundKey {
  if (
    value === 'classic' ||
    value === 'digital' ||
    value === 'morning' ||
    value === 'emergency' ||
    value === 'default'
  ) {
    return value;
  }
  return 'default';
}

export function normalizeDifficultyLevel(value: unknown): DifficultyLevel {
  const n = typeof value === 'string' ? Number(value) : value;
  if (n === 2) return 2;
  if (n === 3) return 3;
  if (n === 4) return 4;
  return 1;
}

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

export function serializeRepeatDays(days: number[]): number[] {
  return days;
}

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
    difficultyLevel: normalizeDifficultyLevel(raw.difficultyLevel),
    soundKey: normalizeSoundKey(raw.soundKey),
    customSoundId: raw.customSoundId ?? null,
    isActive: raw.isActive,
    repeatDays: parseRepeatDays(raw.repeatDays),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}
