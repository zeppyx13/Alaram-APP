import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { getObjectIcon } from '@/constants/objects';
import { getRandomScanObject } from '@/constants/scan-objects';
import { getAlarmById, getScanObjects, triggerAlarmLog } from '@/services/api';
import { normalizeDifficultyLevel, normalizeSoundKey, normalizeTargetObjects } from '@/utils/alarm';
import { setupNotifications } from '@/utils/notifications';
import { pickRandomScanObject } from '@/utils/scan-target';

type AlarmPayload = {
  type?: string;
  alarmId?: number | string;
  label?: string;
  time?: string;
  difficultyLevel?: number | string;
  soundKey?: string;
};

async function handleAlarmResponse(response: Notifications.NotificationResponse) {
  const data = response.notification.request.content.data as AlarmPayload;
  if (data?.type !== 'alarm' || data.alarmId == null) return;

  const alarmId = Number(data.alarmId);

  // Trigger backend log; if it fails, still open the scan screen.
  let logId: string | undefined;
  try {
    const log = await triggerAlarmLog(alarmId);
    if (log?.id != null) logId = String(log.id);
  } catch (err) {
    console.warn('triggerAlarmLog failed, opening scan without logId', err);
  }

  // Resolve exactly one target: prefer the alarm's custom pool from backend,
  // fall back to a local random object if the network/lookup fails.
  let cocoLabel: string;
  let nameId: string;
  // Prefer the alarm's saved difficulty; fall back to the notification payload, then 1.
  let difficultyLevel = normalizeDifficultyLevel(data.difficultyLevel);
  // Prefer the alarm's saved sound; fall back to the notification payload, then default.
  let soundKey = normalizeSoundKey(data.soundKey);
  try {
    const [alarm, scanObjects] = await Promise.all([getAlarmById(alarmId), getScanObjects()]);
    difficultyLevel = normalizeDifficultyLevel(alarm.difficultyLevel);
    soundKey = normalizeSoundKey(alarm.soundKey);
    const pool = normalizeTargetObjects(alarm.targetObjects);
    const picked = pickRandomScanObject(scanObjects, pool);
    if (picked) {
      cocoLabel = picked.cocoLabel;
      nameId = picked.nameId;
    } else {
      const local = getRandomScanObject();
      cocoLabel = local.cocoLabel;
      nameId = local.nameId;
    }
  } catch (err) {
    console.warn('target resolve failed, using local random', err);
    const local = getRandomScanObject();
    cocoLabel = local.cocoLabel;
    nameId = local.nameId;
  }

  router.push({
    pathname: '/scan',
    params: {
      alarmId: String(alarmId),
      logId: logId ?? '',
      targetObject: cocoLabel,
      targetName: nameId,
      targetIcon: getObjectIcon(cocoLabel),
      difficultyLevel: String(difficultyLevel),
      soundKey,
    },
  });
}

export function useNotifications() {
  // Dedupe cold-start response vs the live listener firing for the same tap.
  const handledIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    // expo-notifications has no web implementation; skip the whole runtime there.
    if (Platform.OS === 'web') return;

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
