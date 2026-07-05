import type { DifficultyLevel } from '@/types/alarm';

export const DIFFICULTY_LEVEL = {
  NORMAL: 1,
  FOCUS: 2,
  HARDCORE: 3,
  IMPOSSIBLE_NIGHTMARE: 4,
} as const;

export const DIFFICULTY_LABELS: Record<number, string> = {
  1: 'Normal',
  2: 'Focus',
  3: 'Hardcore',
  4: 'Impossible Nightmare',
};

export const DIFFICULTY_QUESTION_COUNT: Record<number, number> = {
  1: 0,
  2: 1,
  3: 3,
  4: 6,
};

export const DIFFICULTY_DESCRIPTIONS: Record<number, string> = {
  1: 'Scan objek untuk mematikan alarm.',
  2: 'Scan objek + selesaikan 1 soal.',
  3: 'Scan objek + selesaikan 3 soal.',
  4: 'Scan objek + selesaikan 6 soal. Untuk para legend.',
};

// Wake Token costs (must match backend).
export const WAKE_TOKEN_SKIP_COST = 10;
export const WAKE_TOKEN_EMERGENCY_DISMISS_COST = 50;

export function difficultyQuestionCount(level: DifficultyLevel | number): number {
  return DIFFICULTY_QUESTION_COUNT[level] ?? 0;
}

export function difficultyDisplayLabel(level: DifficultyLevel | number): string {
  return DIFFICULTY_LABELS[level] ?? 'Normal';
}
