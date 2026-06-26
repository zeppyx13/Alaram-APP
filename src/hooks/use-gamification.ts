import { useCallback, useEffect, useState } from 'react';

import { getMyGamificationStats } from '@/services/api';
import type { GamificationMe } from '@/types/gamification';
import { getApiErrorMessage } from '@/utils/api-error';

export function useGamification() {
  const [stats, setStats] = useState<GamificationMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'refresh') setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await getMyGamificationStats();
      setStats(data);
    } catch (err) {
      // Endpoint may not be ready — keep UI alive with fallback rendering.
      setError(getApiErrorMessage(err, 'Gagal memuat statistik'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load('initial');
  }, [load]);

  const refetch = useCallback(() => load('refresh'), [load]);

  return { stats, loading, refreshing, error, refetch };
}
