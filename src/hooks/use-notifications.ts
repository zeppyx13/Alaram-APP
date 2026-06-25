import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { resolveScanObjectIcon } from '@/constants/objects';
import { getRandomScanObject } from '@/constants/scan-objects';
import {
  getAlarmById,
  getCustomAlarmSounds,
  getScanObjects,
  triggerAlarmLog,
} from '@/services/api';
import { normalizeDifficultyLevel, normalizeSoundKey, normalizeTargetObjects } from '@/utils/alarm';
import { toAbsoluteAudioUrl } from '@/utils/audio-url';
import { setupNotifications } from '@/utils/notifications';
import { pickRandomScanObject } from '@/utils/scan-target';

type AlarmPayload = {
  type?: string;
  alarmId?: number | string;
  label?: string;
  time?: string;
  difficultyLevel?: number | string;
  soundKey?: string;
  customSoundId?: string | null;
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


  let cocoLabel: string;
  let nameId: string;
  let iconName: string | null = null;
  let difficultyLevel = normalizeDifficultyLevel(data.difficultyLevel);

  let soundKey = normalizeSoundKey(data.soundKey);
  let customSoundId: string | null = data.customSoundId ?? null;
  try {
    const [alarm, scanObjects] = await Promise.all([getAlarmById(alarmId), getScanObjects()]);
    difficultyLevel = normalizeDifficultyLevel(alarm.difficultyLevel);
    soundKey = normalizeSoundKey(alarm.soundKey);
    customSoundId = alarm.customSoundId ?? null;
    const pool = normalizeTargetObjects(alarm.targetObjects);
    const picked = pickRandomScanObject(scanObjects, pool);
    if (picked) {
      cocoLabel = picked.cocoLabel;
      nameId = picked.nameId;
      iconName = picked.emoji ?? null;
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

  // Resolve the custom sound's playable URL. Network failure here must not block
  // the alarm — we fall back to the preset soundKey on the scan screen.
  let customSoundUrl = '';
  if (customSoundId) {
    try {
      const sounds = await getCustomAlarmSounds();
      const match = sounds.find((s) => s.id === customSoundId);
      customSoundUrl = toAbsoluteAudioUrl(match?.fileUrl) ?? '';
    } catch (err) {
      console.warn('custom sound resolve failed, using preset fallback', err);
    }
  }

  router.push({
    pathname: '/scan',
    params: {
      alarmId: String(alarmId),
      logId: logId ?? '',
      targetObject: cocoLabel,
      targetName: nameId,
      targetIcon: resolveScanObjectIcon({ cocoLabel, emoji: iconName }),
      difficultyLevel: String(difficultyLevel),
      soundKey,
      customSoundId: customSoundId ?? '',
      customSoundUrl,
    },
  });
}

export function useNotifications() {
  const handledIds = useRef<Set<string>>(new Set());

  useEffect(() => {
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

    Notifications.getLastNotificationResponseAsync().then(process);

    const sub = Notifications.addNotificationResponseReceivedListener(process);

    return () => {
      active = false;
      sub.remove();
    };
  }, []);
}
