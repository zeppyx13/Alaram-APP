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
import type {
  GamificationMe,
  LeaderboardEntry,
  LeaderboardType,
  WakeResult,
} from '@/types/gamification';
import type {
  CreateIotDevicePayload,
  IotAlarmDismissedPayload,
  IotAlarmRingingPayload,
  IotDevice,
  IotDeviceEvent,
  UpdateIotDevicePayload,
} from '@/types/iot';
import type {
  WakeTokenCheckout,
  WakeTokenPackage,
  WakeTokenSpendResult,
  WakeTokenTransaction,
  WakeTokenWallet,
} from '@/types/wake-token';
import {
  normalizeGamificationMe,
  normalizeLeaderboardEntry,
  normalizeWakeResult,
} from '@/utils/gamification';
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

// Some list endpoints nest the array under `.items`. Keep callers safe with an
// always-array result.
function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as any).items)) {
    return (value as any).items as T[];
  }
  return [];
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

// --- Email verification (OTP) ---
// Protected: user is taken from the JWT, so no email body is sent.
export async function requestVerifyEmailOtp(): Promise<unknown> {
  const res = await api.post('/auth/send-verification-otp', {});
  return unwrap(res.data);
}

export async function resendVerifyEmailOtp(): Promise<unknown> {
  const res = await api.post('/auth/resend-verification-otp', {});
  return unwrap(res.data);
}

export async function confirmVerifyEmailOtp(payload: {
  otp: string;
}): Promise<unknown> {
  const res = await api.post('/auth/verify-email', payload);
  return unwrap(res.data);
}

// --- Forgot / reset password (OTP) ---
// Public endpoints — no token required.
export async function requestForgotPasswordOtp(email: string): Promise<unknown> {
  const res = await api.post('/auth/forgot-password', { email });
  return unwrap(res.data);
}

export async function resetPasswordWithOtp(payload: {
  email: string;
  otp: string;
  newPassword: string;
}): Promise<unknown> {
  const res = await api.post('/auth/reset-password', payload);
  return unwrap(res.data);
}

// Backend has no dedicated resend route for forgot-password — just request again.
export async function resendForgotPasswordOtp(email: string): Promise<unknown> {
  const res = await api.post('/auth/forgot-password', { email });
  return unwrap(res.data);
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

export type DismissResult = {
  log: AlarmLog | null;
  gamification: WakeResult | null;
};

export async function dismissAlarmLog(
  logId: number,
  method: 'scan' | 'skip' = 'scan',
): Promise<DismissResult> {
  const res = await api.patch(`/logs/${logId}/dismiss`, { method });
  const b = res.data as any;
  // Find the gamification object across nesting variants.
  const gamificationRaw =
    b?.data?.gamification ??
    b?.data?.data?.gamification ??
    b?.gamification ??
    b?.data?.result ??
    null;
  const logRaw = b?.data?.log ?? b?.data?.data?.log ?? b?.log ?? b?.data ?? b;
  const gamification = normalizeWakeResult(gamificationRaw ?? logRaw);
  return { log: (logRaw ?? null) as AlarmLog | null, gamification };
}

// --- Gamification ---
// Response nests stats + levelProgress in a container ({ data: { stats, levelProgress } }).
// Find that container, then merge both objects so the normalizer sees every field.
function extractGamificationMe(body: unknown): Record<string, unknown> {
  const b = body as any;
  const containers = [b?.data?.data, b?.data, b];
  for (const c of containers) {
    if (c && typeof c === 'object' && (c.stats || c.gamification || c.levelProgress)) {
      const stats = c.stats ?? c.gamification ?? {};
      const levelProgress = c.levelProgress ?? {};
      return { ...stats, ...levelProgress };
    }
  }
  // Flat shape: stats fields sit directly on data / root.
  const flat = [b?.data?.data, b?.data, b].find(
    (c) => c && typeof c === 'object' && ('totalXp' in c || 'xp' in c || 'level' in c),
  );
  return (flat ?? b?.data ?? b ?? {}) as Record<string, unknown>;
}

export async function getMyGamificationStats(): Promise<GamificationMe> {
  const res = await api.get('/gamification/me');
  const raw = extractGamificationMe(res.data);
  return normalizeGamificationMe(raw);
}

// Dig the entries array out of whatever the backend wraps it in. Current BE
// returns { data: { type, items: [...] } }.
function extractLeaderboard(body: unknown): unknown[] {
  const b = body as any;
  const candidates = [
    b?.data?.items,
    b?.data?.data?.items,
    b?.data?.leaderboard,
    b?.data?.data,
    b?.items,
    b?.leaderboard,
    b?.entries,
    b?.data,
    b,
  ];
  for (const c of candidates) {
    if (Array.isArray(c)) return c;
  }
  return [];
}

export async function getLeaderboard(
  type: LeaderboardType = 'weekly_xp',
  limit = 50,
): Promise<LeaderboardEntry[]> {
  const res = await api.get('/gamification/leaderboard', {
    params: { type, limit },
  });
  // Pass the full envelope so the extractor can reach nested shapes.
  const list = extractLeaderboard(res.data);
  // Trust backend order (incl. fastest_wake ascending) — no FE re-sort.
  return list.map((entry, i) => normalizeLeaderboardEntry(entry, i));
}

// --- IoT physical alarm devices ---
// Routes mirror the backend exactly under /iot (axios baseURL already ends /api).
export async function getIotDevices(): Promise<IotDevice[]> {
  const res = await api.get('/iot/devices');
  return asArray<IotDevice>(unwrap(res.data));
}

export async function createIotDevice(
  payload: CreateIotDevicePayload,
): Promise<IotDevice> {
  const res = await api.post('/iot/devices', payload);
  return unwrap<IotDevice>(res.data);
}

export async function updateIotDevice(
  id: string | number,
  payload: UpdateIotDevicePayload,
): Promise<IotDevice> {
  const res = await api.patch(`/iot/devices/${id}`, payload);
  return unwrap<IotDevice>(res.data);
}

export async function deleteIotDevice(id: string | number): Promise<unknown> {
  const res = await api.delete(`/iot/devices/${id}`);
  return unwrap(res.data);
}

// --- IoT device commands ---
export async function pingIotDevice(id: string | number): Promise<unknown> {
  const res = await api.post(`/iot/devices/${id}/ping`);
  return unwrap(res.data);
}

export async function testRingIotDevice(id: string | number): Promise<unknown> {
  const res = await api.post(`/iot/devices/${id}/test-ring`);
  return unwrap(res.data);
}

export async function stopIotDevice(id: string | number): Promise<unknown> {
  const res = await api.post(`/iot/devices/${id}/stop`);
  return unwrap(res.data);
}

// --- IoT alarm events (FE only hits backend; backend publishes MQTT) ---
export async function sendIotAlarmRinging(
  payload: IotAlarmRingingPayload,
): Promise<unknown> {
  const res = await api.post('/iot/alarm-events/ringing', payload);
  return unwrap(res.data);
}

export async function sendIotAlarmDismissed(
  payload: IotAlarmDismissedPayload,
): Promise<unknown> {
  const res = await api.post('/iot/alarm-events/dismissed', payload);
  return unwrap(res.data);
}

export async function getIotEvents(params?: {
  deviceId?: string | number;
  limit?: number;
}): Promise<IotDeviceEvent[]> {
  const res = await api.get('/iot/events', { params });
  return asArray<IotDeviceEvent>(unwrap(res.data));
}

// --- Wake Tokens ---
// Backend may nest the wallet under { wallet } or return it flat. Keep callers safe.
function normalizeWallet(value: unknown): WakeTokenWallet {
  const w = (value ?? {}) as Record<string, unknown>;
  const inner = (w.wallet ?? w) as Record<string, unknown>;
  const n = (v: unknown) => {
    const x = typeof v === 'string' ? Number(v) : (v as number);
    return typeof x === 'number' && !Number.isNaN(x) ? x : 0;
  };
  return {
    balance: n(inner.balance ?? inner.tokens ?? inner.wakeTokens),
    totalPurchased: n(inner.totalPurchased),
    totalSpent: n(inner.totalSpent),
    totalBonus: n(inner.totalBonus),
  };
}

export async function getWakeTokenWallet(): Promise<WakeTokenWallet> {
  const res = await api.get('/wake-tokens/me');
  return normalizeWallet(unwrap(res.data));
}

export async function getWakeTokenPackages(): Promise<WakeTokenPackage[]> {
  const res = await api.get('/wake-tokens/packages');
  const raw = asArray<Record<string, unknown>>(unwrap(res.data));
  return raw.map((p) => ({
    key: String(p.key ?? p.packageKey ?? ''),
    tokens: Number(p.tokens ?? p.amount ?? 0),
    price: Number(p.price ?? p.priceIdr ?? 0),
    label: String(p.label ?? p.name ?? `${p.tokens ?? 0} Wake Tokens`),
  }));
}

export async function getWakeTokenTransactions(params?: {
  limit?: number;
}): Promise<WakeTokenTransaction[]> {
  const res = await api.get('/wake-tokens/transactions', {
    params: { limit: params?.limit ?? 50 },
  });
  const raw = asArray<Record<string, unknown>>(unwrap(res.data));
  return raw.map((t) => ({
    id: String(t.id ?? ''),
    type: String(t.type ?? ''),
    reason: String(t.reason ?? t.description ?? ''),
    amount: Number(t.amount ?? 0),
    balanceBefore: Number(t.balanceBefore ?? 0),
    balanceAfter: Number(t.balanceAfter ?? 0),
    createdAt: String(t.createdAt ?? ''),
  }));
}

export async function checkoutWakeTokenPackage(packageKey: string): Promise<WakeTokenCheckout> {
  const res = await api.post('/wake-tokens/checkout', { packageKey });
  return unwrap<WakeTokenCheckout>(res.data);
}

function normalizeSpendResult(value: unknown): WakeTokenSpendResult {
  const v = (value ?? {}) as Record<string, unknown>;
  const inner = (v.data ?? v) as Record<string, unknown>;
  const innerWallet = inner.wallet as Record<string, unknown> | undefined;
  const hasWallet =
    innerWallet != null || inner.balance != null || inner.tokens != null;
  return {
    wallet: hasWallet ? normalizeWallet(inner) : null,
    includedWithPro: Boolean(inner.includedWithPro),
  };
}

export async function spendWakeTokenForSkipQuestion(payload: {
  alarmId: string | number;
  difficultyLevel: number;
  questionIndex: number;
}): Promise<WakeTokenSpendResult> {
  const res = await api.post('/wake-tokens/spend/skip-question', {
    alarmId: Number(payload.alarmId),
    difficultyLevel: payload.difficultyLevel,
    questionIndex: payload.questionIndex,
  });
  return normalizeSpendResult(res.data);
}

export async function spendWakeTokenForEmergencyDismiss(payload: {
  alarmId: string | number;
  method?: 'emergency_dismiss';
}): Promise<WakeTokenSpendResult> {
  const res = await api.post('/wake-tokens/spend/emergency-dismiss', {
    alarmId: Number(payload.alarmId),
    method: payload.method ?? 'emergency_dismiss',
  });
  return normalizeSpendResult(res.data);
}
