import { useCallback, useEffect, useState } from 'react';

import { getScanObjects } from '@/services/api';
import type { ScanObject } from '@/types/api';
import { getApiErrorMessage } from '@/utils/api-error';

/** Fetch scan objects from the backend (DB is the source of truth). */
export function useScanObjects() {
  const [objects, setObjects] = useState<ScanObject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setObjects(await getScanObjects());
    } catch (err) {
      setError(getApiErrorMessage(err, 'Gagal memuat daftar objek'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { objects, loading, error, refetch: fetch };
}
