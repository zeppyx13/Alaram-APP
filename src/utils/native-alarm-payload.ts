import { SCAN_OBJECTS } from '@/constants/objects';
import type { NativeAlarmPayload, NativeAlarmTarget } from '@/native/native-alarm';
import type { Alarm } from '@/types/alarm';

import { getNextAlarmDate } from './notifications';

// Network-free fallback so native always has a valid target at trigger time.
const FALLBACK_TARGET: NativeAlarmTarget = {
  cocoLabel: 'bottle',
  nameId: 'Botol Minum',
  icon: 'water-outline',
};

function targetFromLabel(cocoLabel: string): NativeAlarmTarget {
  const match = SCAN_OBJECTS.find((o) => o.cocoLabel === cocoLabel);
  if (!match) return { cocoLabel, nameId: cocoLabel, icon: '' };
  return { cocoLabel: match.cocoLabel, nameId: match.nameId, icon: String(match.ionIcon) };
}

/**
 * Resolve the candidate targets the native receiver will randomly pick from.
 * Resolved at schedule time from local constants — never the backend — so the
 * receiver needs no network when the alarm fires.
 *
 *  - Pro custom pool (alarm.targetObjects) -> those objects.
 *  - Explicit single target (targetObject, not "random") -> just that one.
 *  - Otherwise -> all free (non-Pro) scan objects (random behavior).
 */
function resolveCandidates(alarm: Alarm): NativeAlarmTarget[] {
  const pool = Array.isArray(alarm.targetObjects) ? alarm.targetObjects.filter(Boolean) : [];
  if (pool.length > 0) {
    const mapped = pool.map(targetFromLabel);
    if (mapped.length > 0) return mapped;
  }

  if (alarm.targetObject && alarm.targetObject !== 'random') {
    return [targetFromLabel(alarm.targetObject)];
  }

  const free = SCAN_OBJECTS.filter((o) => !o.isPro).map((o) => ({
    cocoLabel: o.cocoLabel,
    nameId: o.nameId,
    icon: String(o.ionIcon),
  }));
  return free.length > 0 ? free : [FALLBACK_TARGET];
}

/**
 * Build the native alarm payload from an Alarm. Returns null when the time is
 * invalid or there is no future trigger (caller skips native scheduling).
 */
export function buildNativeAlarmPayload(
  alarm: Alarm,
  opts?: { customSoundUrl?: string | null },
): NativeAlarmPayload | null {
  const next = getNextAlarmDate(alarm.time, alarm.repeatDays);
  if (!next) return null;

  return {
    alarmId: String(alarm.id),
    label: alarm.label ?? 'Alarm',
    time: alarm.time,
    isActive: alarm.isActive,
    repeatDays: alarm.repeatDays ?? [],
    nextTriggerAt: next.getTime(),
    difficultyLevel: alarm.difficultyLevel ?? 1,
    soundKey: alarm.soundKey ?? 'default',
    customSoundId: alarm.customSoundId ?? null,
    customSoundUrl: opts?.customSoundUrl ?? null,
    targetCandidates: resolveCandidates(alarm),
    fallbackTarget: FALLBACK_TARGET,
  };
}
