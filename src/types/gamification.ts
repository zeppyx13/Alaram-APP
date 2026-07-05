// Gamification domain types. Backend fields may vary slightly; normalizers in
// src/utils/gamification.ts keep the UI safe when fields are missing.

export type GamificationMe = {
  userId: string | number;
  totalXp: number;
  level: number;
  levelTitle: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressToNextLevel: number; // 0-1 after normalize
  currentStreak: number;
  bestStreak: number;
  totalAlarmsCleared: number;
  totalWakeups: number;
  totalScanWakeups: number;
  normalClears: number;
  focusClears: number;
  hardcoreClears: number;
  fastestWakeSeconds: number | null;
  averageWakeSeconds: number | null;
  weeklyXp: number;
  rank: number | null;
};

// Must match backend VALID_LEADERBOARD_TYPES exactly.
export type LeaderboardType =
  | 'weekly_xp'
  | 'all_time_xp'
  | 'current_streak'
  | 'best_streak'
  | 'fastest_wake';

export type LeaderboardEntry = {
  rank: number;
  userId: string | number;
  displayName: string;
  level: number;
  levelTitle?: string | null;
  score: number;
  metricLabel: string;
  isMe?: boolean;
};

export type WakeResult = {
  alarmId: string | number;
  alarmLabel: string;
  targetObject?: string | null;
  targetName?: string | null;
  difficultyLevel: 1 | 2 | 3 | 4;
  difficultyLabel?: string | null;
  method: string;
  wakeDurationSeconds: number;
  xpEarned: number;
  totalXpAfter: number;
  levelBefore: number;
  levelAfter: number;
  levelUp: boolean;
  currentStreak: number;
  bestStreak: number;
  completedAt: string;
};
