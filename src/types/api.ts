import type { Alarm, AlarmSoundKey, DifficultyLevel } from './alarm';

export type { AlarmSoundKey };

export type AlarmSoundPreset = {
  key: AlarmSoundKey;
  name: string;
  description: string;
};

export type User = {
  id: number;
  email: string;
  name?: string | null;
  isPro: boolean;
  proStartedAt?: string | null;
  proExpiresAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ProCheckoutResponse = {
  orderId: string;
  snapToken?: string | null;
  redirectUrl: string;
};

export type SubscriptionStatus = {
  isPro: boolean;
  plan?: string | null;
  proStartedAt?: string | null;
  proExpiresAt?: string | null;
  daysRemaining?: number | null;
};

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  details?: unknown;
};

export type AuthData = {
  token: string;
  user: User;
};

// Raw alarm shape as returned by the backend (repeatDays may be a JSON string).
export type ApiAlarm = {
  id: number;
  userId?: number;
  label: string;
  time: string;
  targetObject: string;
  targetObjects?: string[] | null;
  difficultyLevel?: number | null;
  soundKey?: AlarmSoundKey | string | null;
  isActive: boolean;
  repeatDays: string | number[] | null;
  createdAt?: string;
  updatedAt?: string;
};

export type AlarmPayload = {
  label: string;
  time: string;
  targetObject?: string;
  targetObjects?: string[] | null;
  difficultyLevel?: DifficultyLevel;
  soundKey?: AlarmSoundKey;
  isActive?: boolean;
  repeatDays?: number[];
};

export type ScanObject = {
  id: number;
  cocoLabel: string;
  nameId: string;
  isPro: boolean;
  emoji?: string | null;
};

export type AlarmLog = {
  id: number;
  alarmId: number;
  userId: number;
  triggeredAt: string;
  dismissedAt?: string | null;
  method: string;
  alarm?: Pick<Alarm, 'id' | 'label' | 'time' | 'targetObject'>;
};

export type { Alarm };
