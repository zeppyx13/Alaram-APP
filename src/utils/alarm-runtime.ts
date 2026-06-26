import {
  cancelNativeAlarm,
  isNativeAlarmSupported,
  scheduleNativeAlarm,
} from '@/native/native-alarm';
import { getCustomAlarmSounds } from '@/services/api';
import type { Alarm } from '@/types/alarm';
import { toAbsoluteAudioUrl } from '@/utils/audio-url';

import { buildNativeAlarmPayload } from './native-alarm-payload';
import { cancelAlarmNotification, scheduleAlarmNotification } from './notifications';

function devLog(...args: unknown[]) {
  if (__DEV__) console.log('[NativeAlarm]', ...args);
}

/**
 * Schedule an alarm. On Android, Native Alarm Mode is primary; expo-notifications
 * is the fallback when native scheduling is unavailable or fails.
 */
export async function syncAlarmSchedule(alarm: Alarm): Promise<void> {
  const alarmId = String(alarm.id);

  // Always clear any previous schedules first to avoid duplicates.
  try {
    await cancelNativeAlarm(alarmId);
  } catch (err) {
    devLog('cancel native (pre-sync) failed', err);
  }
  try {
    await cancelAlarmNotification(alarm.id);
  } catch (err) {
    console.warn('cancelAlarmNotification failed', err);
  }

  if (!alarm.isActive) {
    devLog('alarm inactive, left unscheduled', alarmId);
    return;
  }

  // Try native first on Android.
  const nativeSupported = isNativeAlarmSupported();
  devLog('isNativeAlarmSupported=', nativeSupported);

  if (nativeSupported) {
    let customSoundUrl: string | null = null;
    if (alarm.customSoundId) {
      try {
        const sounds = await getCustomAlarmSounds();
        const match = sounds.find(s => s.id === alarm.customSoundId);
        customSoundUrl = toAbsoluteAudioUrl(match?.fileUrl) ?? null;
      } catch (err) {
        console.warn('Failed to resolve customSoundUrl for native payload', err);
      }
    }

    const payload = buildNativeAlarmPayload(alarm, { customSoundUrl });
    if (payload) {
      try {
        devLog('scheduling native alarm...', {
          alarmId: payload.alarmId,
          nextTriggerAt: payload.nextTriggerAt,
          time: payload.time,
        });
        const res = await scheduleNativeAlarm(payload);
        devLog('✅ Native alarm scheduled', alarmId, 'next=', res.nextTriggerAt);
        return; // native owns this alarm; skip expo fallback
      } catch (err) {
        const errMsg = (err as Error)?.message ?? String(err);
        console.warn('[NativeAlarm] ❌ native schedule FAILED, falling back to expo notification', {
          alarmId,
          error: errMsg,
        });
        devLog('fallback to expo notification reason=', errMsg);
      }
    } else {
      devLog('no future trigger / invalid time, fallback to expo', alarmId);
    }
  } else {
    devLog('native not supported, using expo notification only');
  }

  // Fallback: expo-notifications.
  try {
    await scheduleAlarmNotification(alarm);
    devLog('expo notification scheduled for', alarmId);
  } catch (err) {
    console.warn('scheduleAlarmNotification failed', err);
  }
}

export async function unscheduleAlarm(alarmId: number): Promise<void> {
  try {
    await cancelNativeAlarm(String(alarmId));
  } catch (err) {
    devLog('cancel native failed', err);
  }
  try {
    await cancelAlarmNotification(alarmId);
  } catch (err) {
    console.warn('unscheduleAlarm failed', err);
  }
}
