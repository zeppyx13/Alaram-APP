import { useCallback, useState } from 'react';

import { dismissAlarmLog, getLogs, triggerAlarmLog } from '@/services/api';
import type { AlarmLog } from '@/types/api';
import { getApiErrorMessage } from '@/utils/api-error';

export function useLogs() {
  const [logs, setLogs] = useState<AlarmLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getLogs();
      setLogs(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Gagal mengambil riwayat'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Kept ready for the later notification/scan phase.
  const triggerAlarm = useCallback((alarmId: number) => triggerAlarmLog(alarmId), []);
  const dismissAlarm = useCallback(
    (logId: number, method: 'scan' | 'skip' = 'scan') => dismissAlarmLog(logId, method),
    [],
  );

  return { logs, loading, error, fetchLogs, triggerAlarm, dismissAlarm };
}
