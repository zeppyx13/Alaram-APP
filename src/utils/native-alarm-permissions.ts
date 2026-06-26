import { Alert } from 'react-native';

import {
  canScheduleExactAlarms,
  canUseFullScreenIntent,
  isNativeAlarmSupported,
  openExactAlarmSettings,
} from '@/native/native-alarm';

export type NativeAlarmReadiness = {
  supported: boolean;
  canScheduleExact: boolean;
  canUseFullScreen: boolean;
};

/**
 * Lightweight readiness probe for Native Alarm Mode. Never throws; on non-Android
 * or when the module is missing, everything degrades to false and the app falls
 * back to expo-notifications.
 */
export async function ensureNativeAlarmReady(): Promise<NativeAlarmReadiness> {
  const supported = isNativeAlarmSupported();
  if (!supported) {
    return { supported: false, canScheduleExact: false, canUseFullScreen: false };
  }
  const [canScheduleExact, canUseFullScreen] = await Promise.all([
    canScheduleExactAlarms(),
    canUseFullScreenIntent(),
  ]);
  return { supported, canScheduleExact, canUseFullScreen };
}

/**
 * If native alarm is supported but exact-alarm permission is missing, show a
 * non-blocking prompt to open settings. Without it the app silently falls back
 * to expo-notifications (which still works, just less alarm-like).
 */
export async function maybePromptExactAlarmPermission(): Promise<void> {
  if (!isNativeAlarmSupported()) return;
  const canExact = await canScheduleExactAlarms();
  if (canExact) return;

  Alert.alert(
    'Izin Alarm Presisi',
    'Aktifkan izin alarm presisi agar alarm bisa muncul seperti alarm bawaan.',
    [
      { text: 'Nanti', style: 'cancel' },
      { text: 'Buka Pengaturan', onPress: () => void openExactAlarmSettings() },
    ],
  );
}
