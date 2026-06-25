import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Alarm } from '@/types/alarm';

export const ALARM_CHANNEL_ID = 'alarm';
const NOTIF_KEY_PREFIX = 'falaram.notification.';

// Foreground behavior: show the alarm banner + play default sound.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Compute the next firing Date for an alarm.
 * Day convention: 0 = Sunday ... 6 = Saturday.
 * Returns null if the time string is malformed.
 */
export function getNextAlarmDate(time: string, repeatDays?: number[]): Date | null {
  const match = TIME_PATTERN.exec(time.trim());
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const now = new Date();

  const candidate = new Date(now);
  candidate.setHours(hour, minute, 0, 0);

  if (!repeatDays || repeatDays.length === 0) {
    if (candidate.getTime() <= now.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate;
  }

  // Find the nearest day (0..6 offsets) that matches a repeat day and is in the future.
  for (let offset = 0; offset < 8; offset += 1) {
    const day = new Date(now);
    day.setDate(now.getDate() + offset);
    day.setHours(hour, minute, 0, 0);
    if (repeatDays.includes(day.getDay()) && day.getTime() > now.getTime()) {
      return day;
    }
  }
  return null;
}

export async function setupNotifications(): Promise<boolean> {
  if (!Device.isDevice) {
    console.warn('Notifications require a physical device.');
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
      name: 'Alarm',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250, 250, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: true,
      enableVibrate: true,
    });
  }

  return status === 'granted';
}

export async function scheduleAlarmNotification(alarm: Alarm): Promise<string | null> {
  const date = getNextAlarmDate(alarm.time, alarm.repeatDays);
  if (!date) {
    console.warn(`Invalid alarm time, not scheduling: ${alarm.time}`);
    return null;
  }

  // Avoid stacking duplicates for the same alarm.
  await cancelAlarmNotification(alarm.id);

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'SnapWake',
      body: `Alarm "${alarm.label}" berbunyi. Tap untuk scan objek dan mematikan alarm.`,
      sound: true,
      data: {
        type: 'alarm',
        alarmId: alarm.id,
        label: alarm.label,
        time: alarm.time,
        difficultyLevel: alarm.difficultyLevel ?? 1,
        soundKey: alarm.soundKey ?? 'default',
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: ALARM_CHANNEL_ID,
    },
  });

  await AsyncStorage.setItem(`${NOTIF_KEY_PREFIX}${alarm.id}`, id);
  return id;
}

export async function cancelAlarmNotification(alarmId: string | number): Promise<void> {
  const key = `${NOTIF_KEY_PREFIX}${alarmId}`;
  const id = await AsyncStorage.getItem(key);
  if (id) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (err) {
      console.warn('Failed to cancel notification', err);
    }
    await AsyncStorage.removeItem(key);
  }
}

export async function cancelAllAlarmNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const keys = await AsyncStorage.getAllKeys();
  const alarmKeys = keys.filter((k) => k.startsWith(NOTIF_KEY_PREFIX));
  if (alarmKeys.length > 0) await AsyncStorage.multiRemove(alarmKeys);
}
