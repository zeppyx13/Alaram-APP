import { useCallback, useState } from 'react';

import {
  createAlarm,
  deleteAlarm,
  getAlarms,
  updateAlarm,
} from '@/services/api';
import type { Alarm } from '@/types/alarm';
import type { AlarmPayload } from '@/types/api';
import { getApiErrorMessage } from '@/utils/api-error';
import { normalizeAlarm } from '@/utils/alarm';
import { syncAlarmSchedule, unscheduleAlarm } from '@/utils/alarm-runtime';

export function useAlarms() {
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAlarms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw = await getAlarms();
      setAlarms(raw.map(normalizeAlarm));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Gagal mengambil alarm'));
    } finally {
      setLoading(false);
    }
  }, []);

  const createNewAlarm = useCallback(async (payload: AlarmPayload): Promise<Alarm> => {
    const raw = await createAlarm(payload);
    const alarm = normalizeAlarm(raw);
    setAlarms((prev) => [...prev, alarm]);
    await syncAlarmSchedule(alarm);
    return alarm;
  }, []);

  const updateExistingAlarm = useCallback(
    async (id: number, payload: Partial<AlarmPayload>): Promise<Alarm> => {
      const raw = await updateAlarm(id, payload);
      const alarm = normalizeAlarm(raw);
      setAlarms((prev) => prev.map((a) => (a.id === id ? alarm : a)));
      await syncAlarmSchedule(alarm);
      return alarm;
    },
    [],
  );

  const deleteExistingAlarm = useCallback(async (id: number): Promise<void> => {
    await deleteAlarm(id);
    setAlarms((prev) => prev.filter((a) => a.id !== id));
    await unscheduleAlarm(id);
  }, []);

  const toggleAlarm = useCallback(
    async (id: number, isActive: boolean): Promise<void> => {
      // Optimistic update, revert on failure.
      setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, isActive } : a)));
      try {
        const raw = await updateAlarm(id, { isActive });
        await syncAlarmSchedule(normalizeAlarm(raw));
      } catch (err) {
        setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, isActive: !isActive } : a)));
        throw new Error(getApiErrorMessage(err, 'Gagal mengubah status alarm'));
      }
    },
    [],
  );

  return {
    alarms,
    loading,
    error,
    fetchAlarms,
    createNewAlarm,
    updateExistingAlarm,
    deleteExistingAlarm,
    toggleAlarm,
  };
}
