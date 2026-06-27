import type { Alarm, AlarmSoundKey, DifficultyLevel } from './alarm';

export type { AlarmSoundKey };

export type AlarmSoundPreset = {
  key: AlarmSoundKey;
  name: string;
  description: string;
};

export type CustomAlarmSound = {
  id: string;
  name: string;
  originalName?: string | null;
  fileUrl: string;
  mimeType: string;
  extension: '.mp3' | '.wav' | string;
  sizeBytes: number;
  createdAt?: string;
};

export type User = {
  id: number;
  email: string;
  name?: string | null;
  isPro: boolean;
  isEmailVerified?: boolean;
  emailVerifiedAt?: string | null;
  proStartedAt?: string | null;
  proExpiresAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type OtpPurpose = 'verify_email' | 'forgot_password';

export type VerifyEmailOtpPayload = {
  otp: string;
};

export type ResetPasswordOtpPayload = {
  email: string;
  otp: string;
  newPassword: string;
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

export type ApiAlarm = {
  id: number;
  userId?: number;
  label: string;
  time: string;
  targetObject: string;
  targetObjects?: string[] | null;
  difficultyLevel?: number | null;
  soundKey?: AlarmSoundKey | string | null;
  customSoundId?: string | null;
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
  customSoundId?: string | null;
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
  xpEarned?: number | null;
  wakeDurationSeconds?: number | null;
  alarm?: Pick<Alarm, 'id' | 'label' | 'time' | 'targetObject'>;
};

export type { Alarm };
