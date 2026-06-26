import { NativeModules, Platform } from 'react-native';

/**
 * Safe wrapper around the Android NativeAlarmModule (Native Alarm Mode).
 *
 * Every method fails gracefully: on non-Android, or when the native module is
 * missing, calls become no-ops / `false` so JS can fall back to expo-notifications.
 * Only `scheduleAlarm` rethrows, so callers can detect failure and fall back.
 */

export type NativeAlarmTarget = {
  cocoLabel: string;
  nameId: string;
  icon?: string;
};

export type NativeAlarmPayload = {
  alarmId: string;
  label: string;
  time: string; // "HH:mm"
  isActive: boolean;
  repeatDays: number[]; // JS getDay(): 0=Sun..6=Sat
  nextTriggerAt: number; // epoch millis

  difficultyLevel: number;
  soundKey: string;
  customSoundId?: string | null;
  customSoundUrl?: string | null;

  targetCandidates: NativeAlarmTarget[];
  fallbackTarget?: NativeAlarmTarget;
};

type NativeAlarmModuleType = {
  isAvailable(): Promise<boolean>;
  canScheduleExactAlarms(): Promise<boolean>;
  openExactAlarmSettings(): Promise<void>;
  canUseFullScreenIntent(): Promise<boolean>;
  openFullScreenIntentSettings(): Promise<void>;
  scheduleAlarm(payload: NativeAlarmPayload): Promise<{ scheduled: boolean; nextTriggerAt: number }>;
  cancelAlarm(alarmId: string): Promise<void>;
  cancelAllAlarms(): Promise<void>;
  stopRinging(): Promise<void>;
};

const nativeModule: NativeAlarmModuleType | undefined = NativeModules.NativeAlarmModule;

export function isNativeAlarmSupported(): boolean {
  return Platform.OS === 'android' && !!nativeModule;
}

export async function canScheduleExactAlarms(): Promise<boolean> {
  if (!isNativeAlarmSupported()) return false;
  try {
    return await nativeModule!.canScheduleExactAlarms();
  } catch {
    return false;
  }
}

export async function openExactAlarmSettings(): Promise<void> {
  if (!isNativeAlarmSupported()) return;
  try {
    await nativeModule!.openExactAlarmSettings();
  } catch {
    // ignore
  }
}

export async function canUseFullScreenIntent(): Promise<boolean> {
  if (!isNativeAlarmSupported()) return false;
  try {
    return await nativeModule!.canUseFullScreenIntent();
  } catch {
    return true;
  }
}

export async function openFullScreenIntentSettings(): Promise<void> {
  if (!isNativeAlarmSupported()) return;
  try {
    await nativeModule!.openFullScreenIntentSettings();
  } catch {
    // ignore
  }
}

/**
 * Schedules a native alarm. Rethrows on failure so the caller can fall back to
 * expo-notifications.
 */
export async function scheduleNativeAlarm(
  payload: NativeAlarmPayload,
): Promise<{ scheduled: boolean; nextTriggerAt: number }> {
  if (!isNativeAlarmSupported()) {
    throw new Error('native alarm not supported (module missing)');
  }
  return nativeModule!.scheduleAlarm(payload);
}

export async function cancelNativeAlarm(alarmId: string): Promise<void> {
  if (!isNativeAlarmSupported()) return;
  try {
    await nativeModule!.cancelAlarm(alarmId);
  } catch {
    // ignore
  }
}

export async function cancelAllNativeAlarms(): Promise<void> {
  if (!isNativeAlarmSupported()) return;
  try {
    await nativeModule!.cancelAllAlarms();
  } catch {
    // ignore
  }
}

export async function stopNativeRinging(): Promise<void> {
  if (!isNativeAlarmSupported()) return;
  try {
    await nativeModule!.stopRinging();
  } catch {
    // ignore
  }
}

