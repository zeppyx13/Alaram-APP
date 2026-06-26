import { create } from 'axios';

import { ALARM_SOUND_PRESETS } from '@/constants/alarm-sounds';
import type {
  AlarmLog,
  AlarmPayload,
  AlarmSoundPreset,
  ApiAlarm,
  AuthData,
  CustomAlarmSound,
  ProCheckoutResponse,
  ScanObject,
  SubscriptionStatus,
  User,
} from '@/types/api';
import { mimeFromExtension } from '@/utils/audio-file-validation';
import { getToken } from '@/utils/storage';

const baseURL = process.env.EXPO_PUBLIC_API_URL;

if (!baseURL) {
  console.warn('EXPO_PUBLIC_API_URL is not set. Configure it in .env');
}

export const api = create({
  baseURL,
  timeout: 10000,
  headers: {
    'ngrok-skip-browser-warning': 'true',
  },
});

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function unwrap<T>(body: unknown): T {
  if (body && typeof body === 'object' && 'data' in body) {
    return (body as { data: T }).data;
  }
  return body as T;
}

// --- Health ---
export async function healthCheck() {
  const res = await api.get('/health');
  return unwrap(res.data);
}

export async function dbCheck() {
  const res = await api.get('/health/db');
  return unwrap(res.data);
}

// --- Auth ---
export async function registerUser(payload: {
  email: string;
  password: string;
  name?: string;
}): Promise<AuthData> {
  const res = await api.post('/auth/register', payload);
  return unwrap<AuthData>(res.data);
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<AuthData> {
  const res = await api.post('/auth/login', payload);
  return unwrap<AuthData>(res.data);
}

export async function getMe(): Promise<User> {
  const res = await api.get('/auth/me');
  return unwrap<User>(res.data);
}

// --- Alarms ---
export async function getAlarms(): Promise<ApiAlarm[]> {
  const res = await api.get('/alarms');
  return unwrap<ApiAlarm[]>(res.data);
}

export async function getAlarmById(id: number): Promise<ApiAlarm> {
  const res = await api.get(`/alarms/${id}`);
  return unwrap<ApiAlarm>(res.data);
}

export async function createAlarm(payload: AlarmPayload): Promise<ApiAlarm> {
  const res = await api.post('/alarms', {
    ...payload,
    targetObject: payload.targetObject || 'random',
    targetObjects: payload.targetObjects ?? null,
    difficultyLevel: payload.difficultyLevel ?? 1,
    soundKey: payload.soundKey ?? 'default',
    customSoundId: payload.customSoundId ?? null,
  });
  return unwrap<ApiAlarm>(res.data);
}

export async function updateAlarm(
  id: number,
  payload: Partial<AlarmPayload>,
): Promise<ApiAlarm> {
  const res = await api.put(`/alarms/${id}`, payload);
  return unwrap<ApiAlarm>(res.data);
}

export async function deleteAlarm(id: number): Promise<void> {
  await api.delete(`/alarms/${id}`);
}

// --- Payments / subscription ---
export async function createProCheckout(): Promise<ProCheckoutResponse> {
  const res = await api.post('/payments/pro/checkout');
  return unwrap<ProCheckoutResponse>(res.data);
}

export async function getMySubscription(): Promise<SubscriptionStatus> {
  const res = await api.get('/payments/subscription/me');
  return unwrap<SubscriptionStatus>(res.data);
}

// --- Alarm sounds ---
export async function getAlarmSounds(): Promise<AlarmSoundPreset[]> {
  try {
    const res = await api.get('/alarm-sounds');
    const data = unwrap<AlarmSoundPreset[]>(res.data);
    return Array.isArray(data) && data.length > 0 ? data : ALARM_SOUND_PRESETS;
  } catch (err) {
    console.warn('getAlarmSounds failed, using fallback presets', err);
    return ALARM_SOUND_PRESETS;
  }
}

// --- Custom alarm sounds (Pro only) ---
function safeDecode(value?: string | null): string | null {
  if (value == null) return value ?? null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// Backend nests the array unpredictably: envelope.data.data, envelope.data,
// or a bare array. Dig through each candidate shape until we find the array.
function extractCustomSounds(input: unknown): CustomAlarmSound[] {
  const a = input as any;
  const candidates = [a?.data?.data, a?.data, a];
  for (const c of candidates) {
    if (Array.isArray(c)) return c as CustomAlarmSound[];
    if (c && Array.isArray(c.data)) return c.data as CustomAlarmSound[];
  }
  return [];
}

export async function getCustomAlarmSounds(): Promise<CustomAlarmSound[]> {
  const res = await api.get('/alarm-sounds/custom');
  // Pass the full envelope (res.data) so the extractor can reach .data.data.
  const sounds = extractCustomSounds(res.data).map((s) => ({
    ...s,
    name: safeDecode(s.name) ?? s.name,
    originalName: safeDecode(s.originalName),
  }));
  if (__DEV__) {
    console.log('[custom-sounds] normalized', { count: sounds.length });
  }
  return sounds;
}

export async function uploadCustomAlarmSound(input: {
  uri: string;
  name: string;
  mimeType?: string | null;
  displayName?: string;
}): Promise<CustomAlarmSound> {
  const formData = new FormData();
  formData.append('file', {
    uri: input.uri,
    name: input.name,
    type: input.mimeType || mimeFromExtension(input.name),
  } as any);

  if (input.displayName?.trim()) {
    formData.append('name', input.displayName.trim());
  }

  const res = await api.post('/alarm-sounds/custom', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  const body = res.data as any;
  // Tolerate the same nesting variance as the list endpoint.
  const obj = (body?.data?.data ?? body?.data ?? body) as CustomAlarmSound;
  return { ...obj, name: safeDecode(obj?.name) ?? obj?.name, originalName: safeDecode(obj?.originalName) };
}

export async function deleteCustomAlarmSound(id: string): Promise<void> {
  await api.delete(`/alarm-sounds/custom/${id}`);
}

// --- Scan objects ---
export async function getScanObjects(): Promise<ScanObject[]> {
  const res = await api.get('/scan-objects');
  return unwrap<ScanObject[]>(res.data);
}

// --- Logs ---
export async function getLogs(): Promise<AlarmLog[]> {
  const res = await api.get('/logs');
  return unwrap<AlarmLog[]>(res.data);
}

export async function createLog(payload: {
  alarmId: number;
  method?: string;
}): Promise<AlarmLog> {
  const res = await api.post('/logs', payload);
  return unwrap<AlarmLog>(res.data);
}

export async function triggerAlarmLog(alarmId: number): Promise<AlarmLog> {
  const res = await api.post('/logs/trigger', { alarmId });
  return unwrap<AlarmLog>(res.data);
}

export async function dismissAlarmLog(
  logId: number,
  method: 'scan' | 'skip' = 'scan',
): Promise<AlarmLog> {
  const res = await api.patch(`/logs/${logId}/dismiss`, { method });
  return unwrap<AlarmLog>(res.data);
}
