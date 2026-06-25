import type { Alarm } from '@/types/alarm';

import { cancelAlarmNotification, scheduleAlarmNotification } from './notifications';

export async function syncAlarmSchedule(alarm: Alarm): Promise<void> {
  try {
    await cancelAlarmNotification(alarm.id);
    if (alarm.isActive) {
      await scheduleAlarmNotification(alarm);
    }
  } catch (err) {
    console.warn('syncAlarmSchedule failed', err);
  }
}

export async function unscheduleAlarm(alarmId: number): Promise<void> {
  try {
    await cancelAlarmNotification(alarmId);
  } catch (err) {
    console.warn('unscheduleAlarm failed', err);
  }
}
