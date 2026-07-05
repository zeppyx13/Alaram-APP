import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { WakeResult } from '@/types/gamification';
import { difficultyLabel, formatDuration, getLevelTitle } from '@/utils/gamification';
import { clearLatestWakeResult, getLatestWakeResult } from '@/utils/storage';

export default function WakeResultScreen() {
  const [result, setResult] = useState<WakeResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getLatestWakeResult()
      .then((r) => {
        if (active) setResult(r);
      })
      .finally(() => {
        if (active) setLoading(false);
        // Consume the result so a relaunch doesn't replay it.
        clearLatestWakeResult().catch(() => {});
      });
    return () => {
      active = false;
    };
  }, []);

  const goHome = () => router.replace('/(tabs)/home');

  const handleShare = async () => {
    if (!result) return;
    const lines = [
      `I beat my alarm in ${formatDuration(result.wakeDurationSeconds)} on SnapWake 🔥`,
      `+${result.xpEarned} XP · Level ${result.levelAfter} · ${result.currentStreak}-day streak`,
    ];
    if (result.targetName) lines.push(`Scanned: ${result.targetName}`);
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      // User cancelled share — ignore.
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (!result) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.title}>Wake Complete 🎉</Text>
          <Text style={styles.muted}>Alarm berhasil dimatikan.</Text>
          <View style={styles.actions}>
            <AppButton title="Back Home" onPress={goHome} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const levelTitle = getLevelTitle(result.levelAfter);
  const isEmergency = result.method === 'emergency_dismiss';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <View>
          <Text style={styles.kicker}>{isEmergency ? 'Emergency Dismiss ⚠️' : 'Wake Complete 🎉'}</Text>

          {result.levelUp ? (
            <View style={styles.levelUpBanner}>
              <Text style={styles.levelUpTitle}>LEVEL UP!</Text>
              <Text style={styles.levelUpText}>
                Level {result.levelBefore} → Level {result.levelAfter}
              </Text>
            </View>
          ) : null}

          <View style={styles.xpBlock}>
            <Text style={styles.xpBig}>+{result.xpEarned}</Text>
            <Text style={styles.xpLabel}>XP</Text>
          </View>

          <View style={styles.levelBadgeRow}>
            <View style={styles.levelBadge}>
              <Text style={styles.levelNumber}>{result.levelAfter}</Text>
            </View>
            <View>
              <Text style={styles.levelTitle}>Level {result.levelAfter}</Text>
              <Text style={styles.levelSub}>{levelTitle}</Text>
            </View>
          </View>

          <View style={styles.statsCard}>
            <StatRow icon="flame" label="Streak" value={`${result.currentStreak} day`} />
            <StatRow
              icon="timer-outline"
              label="Cleared in"
              value={formatDuration(result.wakeDurationSeconds)}
            />
            {result.targetName ? (
              <StatRow icon="camera-outline" label="Target" value={result.targetName} />
            ) : null}
            <StatRow
              icon="flash-outline"
              label="Mode"
              value={result.difficultyLabel || difficultyLabel(result.difficultyLevel)}
            />
            {isEmergency ? (
              <StatRow icon="warning-outline" label="Method" value="Emergency Dismiss" />
            ) : null}
          </View>
        </View>

        <View style={styles.actions}>
          <AppButton title="Share Result" onPress={handleShare} />
          <AppButton title="Back Home" variant="secondary" onPress={goHome} />
        </View>
      </View>
    </SafeAreaView>
  );
}

function StatRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.statRow}>
      <View style={styles.statLeft}>
        <Ionicons name={icon} size={18} color={Colors.accent} />
        <Text style={styles.statLabel}>{label}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxxl,
    paddingBottom: Spacing.xl,
    justifyContent: 'space-between',
  },
  kicker: {
    color: Colors.primarySoft,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  title: {
    color: Colors.primarySoft,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  muted: {
    color: Colors.textSubtle,
    fontSize: 14,
    textAlign: 'center',
  },
  levelUpBanner: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.surfaceSoft,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  levelUpTitle: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },
  levelUpText: {
    color: Colors.primarySoft,
    fontSize: 14,
    fontWeight: '600',
  },
  xpBlock: {
    marginTop: Spacing.xxl,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  xpBig: {
    color: Colors.primary,
    fontSize: 72,
    fontWeight: '900',
    lineHeight: 76,
  },
  xpLabel: {
    color: Colors.accent,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: Spacing.md,
  },
  levelBadgeRow: {
    marginTop: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  levelBadge: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelNumber: {
    color: Colors.darkBrown,
    fontSize: 24,
    fontWeight: '900',
  },
  levelTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  levelSub: {
    color: Colors.accent,
    fontSize: 14,
    fontWeight: '600',
  },
  statsCard: {
    marginTop: Spacing.xxl,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  statLabel: {
    color: Colors.textSubtle,
    fontSize: 14,
  },
  statValue: {
    color: Colors.primarySoft,
    fontSize: 15,
    fontWeight: '700',
  },
  actions: {
    gap: Spacing.md,
  },
});
