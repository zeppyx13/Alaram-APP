import { sendIotAlarmDismissed, sendIotAlarmRinging } from '@/services/api';

import { getDefaultIotDeviceId, getIotEnabled } from './iot-device-storage';

// Tracks which alarm ringing sessions already pushed a RING event, so a
// re-rendering scan screen never spams the backend. Cleared on dismiss.
const sentRingingAlarmIds = new Set<string>();

// Fire-and-forget. Never throws — IoT failure must not block the alarm/scan UI.
export async function notifyIotAlarmRingingOnce(
  alarmId: string | number,
): Promise<void> {
  const key = String(alarmId);
  if (sentRingingAlarmIds.has(key)) return;
  sentRingingAlarmIds.add(key);

  try {
    if (!(await getIotEnabled())) {
      sentRingingAlarmIds.delete(key);
      return;
    }
    const deviceId = await getDefaultIotDeviceId();
    await sendIotAlarmRinging({ alarmId, deviceId: deviceId ?? undefined });
  } catch (error) {
    console.warn('[IoT] Failed to send ringing event', error);
  }
}

// Always attempts STOP when IoT is enabled, even if RING earlier failed. Clears
// the ringing-session guard so a future ring re-sends.
export async function notifyIotAlarmDismissed(
  alarmId: string | number,
): Promise<void> {
  try {
    if (!(await getIotEnabled())) return;
    const deviceId = await getDefaultIotDeviceId();
    await sendIotAlarmDismissed({ alarmId, deviceId: deviceId ?? undefined });
  } catch (error) {
    console.warn('[IoT] Failed to send dismissed event', error);
  } finally {
    sentRingingAlarmIds.delete(String(alarmId));
  }
}
