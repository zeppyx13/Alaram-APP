import type { GamificationMe, LeaderboardEntry, WakeResult } from '@/types/gamification';

function num(value: unknown, fallback = 0): number {
  const n = typeof value === 'string' ? Number(value) : (value as number);
  return typeof n === 'number' && !Number.isNaN(n) ? n : fallback;
}

function nullableNum(value: unknown): number | null {
  if (value == null) return null;
  const n = typeof value === 'string' ? Number(value) : (value as number);
  return typeof n === 'number' && !Number.isNaN(n) ? n : null;
}

export function formatDuration(seconds?: number | null): string {
  if (seconds == null || Number.isNaN(seconds)) return '-';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

export function normalizeProgress(value?: number | null): number {
  if (value == null || Number.isNaN(value)) return 0;
  if (value > 1) return Math.max(0, Math.min(1, value / 100));
  return Math.max(0, Math.min(1, value));
}

export function getLevelTitle(level: number): string {
  if (level >= 50) return 'SnapWake Legend';
  if (level >= 35) return 'No Sleep Warrior';
  if (level >= 20) return 'Alarm Slayer';
  if (level >= 10) return 'Morning Hunter';
  if (level >= 5) return 'Wake Fighter';
  return 'Sleepy Rookie';
}

export function formatXp(value: number): string {
  return num(value).toLocaleString('en-US');
}

// Defensive normalizers — backend fields may be partial or named differently.
export function normalizeGamificationMe(raw: unknown): GamificationMe {
  const r = (raw ?? {}) as Record<string, unknown>;
  const level = num(r.level, 1);
  const totalWakeups = num(
    r.totalWakeups ??
      r.totalAlarmsCleared ??
      r.alarmsCleared ??
      r.clearedAlarms ??
      r.totalCleared ??
      r.completedAlarms,
  );
  const totalScanWakeups = num(r.totalScanWakeups ?? totalWakeups);
  const totalAlarmsCleared = num(
    r.totalAlarmsCleared ?? r.totalWakeups ?? r.totalScanWakeups ?? totalWakeups,
  );
  const stats = {
    userId: (r.userId as string | number) ?? '',
    totalXp: num(r.totalXp ?? r.xp),
    level,
    levelTitle: (r.levelTitle as string) || getLevelTitle(level),
    currentLevelXp: num(r.currentLevelXp ?? r.xpForCurrentLevel),
    nextLevelXp: num(r.nextLevelXp ?? r.xpForNextLevel),
    // Backend exposes progress as levelProgress.progressPercent (0-100).
    progressToNextLevel: normalizeProgress(
      num(r.progressToNextLevel ?? r.progressPercent),
    ),
    currentStreak: num(r.currentStreak),
    bestStreak: num(r.bestStreak),
    totalAlarmsCleared,
    totalWakeups,
    totalScanWakeups,
    normalClears: num(r.normalClears),
    focusClears: num(r.focusClears),
    hardcoreClears: num(r.hardcoreClears),
    fastestWakeSeconds: nullableNum(r.fastestWakeSeconds ?? r.fastestWake),
    averageWakeSeconds: nullableNum(r.averageWakeSeconds),
    weeklyXp: num(r.weeklyXp),
    rank: nullableNum(r.rank),
  };
  return stats;
}

export function normalizeLeaderboardEntry(raw: unknown, index: number): LeaderboardEntry {
  const r = (raw ?? {}) as Record<string, unknown>;
  const user = (r.user ?? {}) as Record<string, unknown>;
  const level = num(r.level ?? user.level, 1);
  const displayName =
    (r.displayName as string) ||
    (user.name as string) ||
    (r.name as string) ||
    (r.email as string) ||
    (user.email as string) ||
    'Unknown Fighter';
  const score = num(
    r.score ?? r.totalXp ?? r.weeklyXp ?? r.allTimeXp ?? r.xp ?? r.fastestWakeSeconds ?? user.totalXp,
  );
  return {
    rank: num(r.rank ?? r.position, index + 1),
    userId: (r.userId as string | number) ?? (user.id as string | number) ?? index,
    displayName,
    level,
    levelTitle: (r.levelTitle as string) || getLevelTitle(level),
    score,
    metricLabel: (r.metricLabel as string) || String(score),
    isMe: Boolean(r.isMe),
  };
}

// Pull a gamification result out of a dismiss response, whatever shape it takes.
// Backend uses { level, previousLevel, leveledUp, totalXp }; older/local shapes
// use { levelAfter, levelBefore, levelUp, totalXpAfter }. Accept both.
export function normalizeWakeResult(raw: unknown): WakeResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  // Require at least an XP signal to treat this as a real gamification result.
  if (r.xpEarned == null && r.totalXp == null && r.totalXpAfter == null) return null;
  const levelBefore = num(r.previousLevel ?? r.levelBefore, num(r.level ?? r.levelAfter, 1));
  const levelAfter = num(r.level ?? r.levelAfter, levelBefore);
  const diff = num(r.difficultyLevel, 0);
  const leveledUp = r.leveledUp ?? r.levelUp;
  return {
    alarmId: (r.alarmId as string | number) ?? '',
    alarmLabel: (r.alarmLabel as string) || 'Alarm',
    targetObject: (r.targetObject as string) ?? null,
    targetName: (r.targetName as string) ?? null,
    difficultyLevel: (diff === 2 || diff === 3 || diff === 4 ? diff : 1) as 1 | 2 | 3 | 4,
    difficultyLabel: (r.difficultyLabel as string) ?? null,
    method: (r.method as string) || 'scan',
    wakeDurationSeconds: num(r.wakeDurationSeconds),
    xpEarned: num(r.xpEarned),
    totalXpAfter: num(r.totalXp ?? r.totalXpAfter),
    levelBefore,
    levelAfter,
    levelUp: leveledUp != null ? Boolean(leveledUp) : levelAfter > levelBefore,
    currentStreak: num(r.currentStreak),
    bestStreak: num(r.bestStreak),
    completedAt: (r.completedAt as string) || new Date().toISOString(),
  };
}

export function difficultyLabel(level: number): string {
  if (level >= 4) return 'Impossible Nightmare';
  if (level === 3) return 'Hardcore';
  if (level === 2) return 'Focus';
  return 'Normal';
}
