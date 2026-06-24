import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';

import { getRandomScanObject } from '@/constants/scan-objects';
import { triggerAlarmLog } from '@/services/api';
import { setupNotifications } from '@/utils/notifications';

type AlarmPayload = {
  type?: string;
  alarmId?: number | string;
  label?: string;
  time?: string;
};

async function handleAlarmResponse(response: Notifications.NotificationResponse) {
  const data = response.notification.request.content.data as AlarmPayload;
  if (data?.type !== 'alarm' || data.alarmId == null) return;

  const alarmId = Number(data.alarmId);
  const target = getRandomScanObject();

  // Trigger backend log; if it fails, still open the scan screen.
  let logId: string | undefined;
  try {
    const log = await triggerAlarmLog(alarmId);
    if (log?.id != null) logId = String(log.id);
  } catch (err) {
    console.warn('triggerAlarmLog failed, opening scan without logId', err);
  }

  router.push({
    pathname: '/scan',
    params: {
      alarmId: String(alarmId),
      logId: logId ?? '',
      targetObject: target.cocoLabel,
      targetName: target.nameId,
      targetIcon: target.ionIcon,
    },
  });
}

export function useNotifications() {
  // Dedupe cold-start response vs the live listener firing for the same tap.
  const handledIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;

    setupNotifications().catch((err) => console.warn('setupNotifications failed', err));

    const process = (response: Notifications.NotificationResponse | null) => {
      if (!response || !active) return;
      const id = response.notification.request.identifier;
      if (handledIds.current.has(id)) return;
      handledIds.current.add(id);
      handleAlarmResponse(response);
    };

    // Cold start: app launched by tapping a notification.
    Notifications.getLastNotificationResponseAsync().then(process);

    // Live taps while app is running/backgrounded.
    const sub = Notifications.addNotificationResponseReceivedListener(process);

    return () => {
      active = false;
      sub.remove();
    };
  }, []);
}
