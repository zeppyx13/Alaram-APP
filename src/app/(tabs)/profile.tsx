import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useGamification } from '@/hooks/use-gamification';
import { useWakeTokens } from '@/hooks/use-wake-tokens';
import { formatDuration, formatXp, getLevelTitle, normalizeProgress } from '@/utils/gamification';

export default function ProfileScreen() {
  const { user, authenticated, logout, refreshUser } = useAuth();
  const { stats, refreshing, refetch } = useGamification();
  const { balance, refreshWallet } = useWakeTokens();
  const isPro = Boolean(user?.isPro);

  // Refresh user + gamification when the tab gains focus.
  useFocusEffect(
    useCallback(() => {
      if (authenticated) {
        refreshUser().catch(() => {});
        refetch();
        refreshWallet().catch(() => {});
      }
    }, [authenticated, refreshUser, refetch, refreshWallet]),
  );

  const level = stats?.level ?? 1;
  const levelTitle = stats?.levelTitle || getLevelTitle(level);
  const totalXp = stats?.totalXp ?? 0;
  const nextLevelXp = stats?.nextLevelXp ?? 0;
  const progress = normalizeProgress(stats?.progressToNextLevel);
  const hasStats = stats != null && totalXp > 0;

  const displayName = user?.name?.trim() || user?.email || 'Guest User';
  const initial = displayName.charAt(0).toUpperCase();

  const formatDate = (value?: string | null) => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(date);
  };

  const proUntil = isPro ? formatDate(user?.proExpiresAt) : null;

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text style={styles.header}>Profile</Text>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          authenticated ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refetch}
              tintColor={Colors.primary}
            />
          ) : undefined
        }>
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{authenticated ? initial : 'G'}</Text>
          </View>
          <Text style={styles.name}>{authenticated ? displayName : 'Guest User'}</Text>
          <Text style={styles.meta}>
            {authenticated ? (user?.email ?? '') : 'Not signed in'}
          </Text>

          {authenticated ? (
            isPro ? (
              <>
                <View style={styles.proBadge}>
                  <Ionicons name="diamond" size={14} color={Colors.darkBrown} />
                  <Text style={styles.proBadgeText}>Pro Plan</Text>
                </View>
                {proUntil ? <Text style={styles.proUntil}>Aktif sampai {proUntil}</Text> : null}
              </>
            ) : (
              <Text style={styles.freePlan}>Free Plan</Text>
            )
          ) : null}
        </View>

        {authenticated ? (
          <View style={styles.gameCard}>
            <View style={styles.gameHead}>
              <View style={styles.levelBadge}>
                <Text style={styles.levelBadgeText}>{level}</Text>
              </View>
              <View style={styles.gameHeadBody}>
                <Text style={styles.gameLevelTitle}>Level {level}</Text>
                <Text style={styles.gameLevelSub}>{levelTitle}</Text>
              </View>
            </View>

            {hasStats ? (
              <>
                <Text style={styles.xpText}>
                  XP {formatXp(totalXp)}
                  {nextLevelXp > 0 ? ` / ${formatXp(nextLevelXp)}` : ''}
                </Text>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
                </View>

                <View style={styles.statGrid}>
                  <Text style={styles.statItem}>
                    🔥 Current Streak: {stats?.currentStreak ?? 0} days
                  </Text>
                  <Text style={styles.statItem}>
                    🏆 Best Streak: {stats?.bestStreak ?? 0} days
                  </Text>
                  <Text style={styles.statItem}>
                    ⚡ Fastest Wake: {formatDuration(stats?.fastestWakeSeconds)}
                  </Text>
                  <Text style={styles.statItem}>
                    📷 Cleared: {stats?.totalAlarmsCleared ?? 0} alarms
                  </Text>
                </View>
              </>
            ) : (
              <Text style={styles.gameFallback}>
                {formatXp(totalXp)} XP{'\n'}Start clearing alarms to earn XP.
              </Text>
            )}

            <Pressable style={styles.leagueButton} onPress={() => router.push('/leaderboard')}>
              <Ionicons name="trophy" size={16} color={Colors.darkBrown} />
              <Text style={styles.leagueButtonText}>Wake League</Text>
            </Pressable>
          </View>
        ) : null}

        {authenticated ? (
          <Pressable style={styles.wakeCard} onPress={() => router.push('/wake-tokens')}>
            <View style={styles.wakeIcon}>
              <Ionicons name="flash" size={22} color={Colors.primarySoft} />
            </View>
            <View style={styles.wakeBody}>
              <Text style={styles.wakeTitle}>Wake Tokens</Text>
              <Text style={styles.wakeBalance}>Balance: {balance}</Text>
              {isPro ? (
                <Text style={styles.wakeSub}>
                  Unlimited skips & emergency dismiss included with Pro
                </Text>
              ) : null}
            </View>
            <View style={styles.wakeBuy}>
              <Text style={styles.wakeBuyText}>Buy</Text>
            </View>
          </Pressable>
        ) : null}

        {authenticated && !isPro ? (
          <Pressable style={styles.upgradeCard} onPress={() => router.push('/upgrade-plan')}>
            <View style={styles.upgradeIcon}>
              <Ionicons name="diamond" size={22} color={Colors.primarySoft} />
            </View>
            <View style={styles.upgradeBody}>
              <Text style={styles.upgradeTitle}>Upgrade ke Pro</Text>
              <Text style={styles.upgradeSubtitle}>
                Buka fitur custom scan target dan pengalaman alarm yang lebih fleksibel.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textSubtle} />
          </Pressable>
        ) : null}

        {authenticated ? (
          <Pressable style={styles.entryCard} onPress={() => router.push('/iot-devices')}>
            <View style={styles.entryIcon}>
              <Ionicons name="hardware-chip-outline" size={22} color={Colors.primarySoft} />
            </View>
            <View style={styles.entryBody}>
              <Text style={styles.entryTitle}>Physical Alarm Device</Text>
              <Text style={styles.entrySubtitle}>Connect ESP32 alarm clock</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textSubtle} />
          </Pressable>
        ) : null}

        {authenticated ? (
          <Pressable style={styles.button} onPress={handleLogout}>
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.button} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.buttonText}>Login / Register</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '700',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
  },
  gameCard: {
    backgroundColor: Colors.surfaceSoft,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  gameHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  levelBadge: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: {
    color: Colors.darkBrown,
    fontSize: 22,
    fontWeight: '900',
  },
  gameHeadBody: {
    flex: 1,
  },
  gameLevelTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  gameLevelSub: {
    color: Colors.accent,
    fontSize: 14,
    fontWeight: '600',
  },
  xpText: {
    color: Colors.primarySoft,
    fontSize: 14,
    fontWeight: '600',
  },
  progressTrack: {
    height: 10,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  statGrid: {
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  statItem: {
    color: Colors.text,
    fontSize: 14,
  },
  gameFallback: {
    color: Colors.textSubtle,
    fontSize: 14,
    lineHeight: 22,
  },
  leagueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
  },
  leagueButtonText: {
    color: Colors.darkBrown,
    fontSize: 15,
    fontWeight: '800',
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  avatarText: {
    color: Colors.primary,
    fontSize: 28,
    fontWeight: '700',
  },
  name: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '600',
  },
  meta: {
    color: Colors.textSubtle,
    fontSize: 14,
  },
  freePlan: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '600',
    marginTop: Spacing.xs,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    marginTop: Spacing.xs,
  },
  proBadgeText: {
    color: Colors.darkBrown,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  proUntil: {
    color: Colors.textSubtle,
    fontSize: 12,
    marginTop: Spacing.xs,
  },
  wakeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  wakeIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wakeBody: {
    flex: 1,
    gap: Spacing.xs,
  },
  wakeTitle: {
    color: Colors.primarySoft,
    fontSize: 16,
    fontWeight: '700',
  },
  wakeBalance: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  wakeSub: {
    color: Colors.accent,
    fontSize: 12,
    lineHeight: 16,
  },
  wakeBuy: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  wakeBuyText: {
    color: Colors.darkBrown,
    fontSize: 13,
    fontWeight: '800',
  },
  upgradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.accent,
    padding: Spacing.lg,
  },
  upgradeIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeBody: {
    flex: 1,
    gap: Spacing.xs,
  },
  upgradeTitle: {
    color: Colors.primarySoft,
    fontSize: 16,
    fontWeight: '700',
  },
  upgradeSubtitle: {
    color: Colors.accent,
    fontSize: 13,
    lineHeight: 18,
  },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  entryIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryBody: {
    flex: 1,
    gap: Spacing.xs,
  },
  entryTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  entrySubtitle: {
    color: Colors.textSubtle,
    fontSize: 13,
  },
  button: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  buttonText: {
    color: Colors.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  logoutText: {
    color: Colors.danger,
    fontSize: 15,
    fontWeight: '600',
  },
});
