import { useCallback, useEffect, useState } from 'react';

import {
  createIotDevice,
  deleteIotDevice,
  getIotDevices,
  getIotEvents,
  pingIotDevice,
  stopIotDevice,
  testRingIotDevice,
  updateIotDevice,
} from '@/services/api';
import type {
  CreateIotDevicePayload,
  IotDevice,
  IotDeviceEvent,
  UpdateIotDevicePayload,
} from '@/types/iot';
import { getApiErrorMessage } from '@/utils/api-error';

export function useIotDevices() {
  const [devices, setDevices] = useState<IotDevice[]>([]);
  const [events, setEvents] = useState<IotDeviceEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'refresh') setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      const list = await getIotDevices();
      setDevices(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Gagal memuat device'));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load('initial');
  }, [load]);

  const refresh = useCallback(() => load('refresh'), [load]);

  // Mutations re-fetch the list so local state stays in sync with the backend.
  const createDevice = useCallback(
    async (payload: CreateIotDevicePayload): Promise<IotDevice> => {
      const device = await createIotDevice(payload);
      await load('refresh');
      return device;
    },
    [load],
  );

  const updateDevice = useCallback(
    async (id: string | number, payload: UpdateIotDevicePayload): Promise<IotDevice> => {
      const device = await updateIotDevice(id, payload);
      await load('refresh');
      return device;
    },
    [load],
  );

  const deleteDevice = useCallback(
    async (id: string | number): Promise<void> => {
      await deleteIotDevice(id);
      await load('refresh');
    },
    [load],
  );

  const pingDevice = useCallback((id: string | number) => pingIotDevice(id), []);
  const testRingDevice = useCallback((id: string | number) => testRingIotDevice(id), []);
  const stopDevice = useCallback((id: string | number) => stopIotDevice(id), []);

  const loadEvents = useCallback(async (deviceId?: string | number, limit = 50) => {
    try {
      const list = await getIotEvents({ deviceId, limit });
      setEvents(list);
    } catch (err) {
      console.warn('[IoT] Failed to load events', err);
    }
  }, []);

  return {
    devices,
    events,
    isLoading,
    isRefreshing,
    error,
    refresh,
    createDevice,
    updateDevice,
    deleteDevice,
    pingDevice,
    testRingDevice,
    stopDevice,
    loadEvents,
  };
}
