import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { getLeaderboard } from '@/services/api';
import type { LeaderboardEntry, LeaderboardType } from '@/types/gamification';
import { getApiErrorMessage } from '@/utils/api-error';

const LEADERBOARD_TABS: { type: LeaderboardType; label: string }[] = [
  { type: 'weekly_xp', label: 'Weekly XP' },
  { type: 'all_time_xp', label: 'All Time XP' },
  { type: 'current_streak', label: 'Current Streak' },
  { type: 'best_streak', label: 'Best Streak' },
  { type: 'fastest_wake', label: 'Fastest Wake' },
];

export default function LeaderboardScreen() {
  const [type, setType] = useState<LeaderboardType>('weekly_xp');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (activeType: LeaderboardType) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getLeaderboard(activeType, 50);
      setEntries(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Leaderboard type tidak valid atau endpoint gagal.'));
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(type);
  }, [type, load]);

  const renderBody = () => {
    if (loading) {
      return (
        <View style={styles.stateBox}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>
            {error ?? 'Leaderboard type tidak valid atau endpoint gagal.'}
          </Text>
          <View style={styles.retry}>
            <AppButton title="Retry" onPress={() => load(type)} fullWidth={false} />
          </View>
        </View>
      );
    }
    if (entries.length === 0) {
      return (
        <View style={styles.stateBox}>
          <Ionicons name="trophy-outline" size={48} color={Colors.primary} />
          <Text style={styles.emptyText}>No wake warriors yet. Clear your first alarm.</Text>
        </View>
      );
    }
    return (
      <View style={styles.list}>
        {entries.map((entry) => (
          <View
            key={`${entry.userId}-${entry.rank}`}
            style={[styles.row, entry.isMe && styles.rowMe]}>
            <View style={[styles.rankPill, entry.rank <= 3 && styles.rankPillTop]}>
              <Text style={[styles.rankText, entry.rank <= 3 && styles.rankTextTop]}>
                {entry.rank}
              </Text>
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowName} numberOfLines={1}>
                {entry.displayName}
              </Text>
              <Text style={styles.rowSub} numberOfLines={1}>
                Lv. {entry.level}
                {entry.levelTitle ? ` · ${entry.levelTitle}` : ''}
              </Text>
            </View>
            <Text style={styles.rowValue}>{entry.metricLabel}</Text>
            {entry.isMe ? <Text style={styles.youTag}>YOU</Text> : null}
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </Pressable>
        <View>
          <Text style={styles.header}>Wake League</Text>
          <Text style={styles.subtitle}>Compete with other wake fighters.</Text>
        </View>
      </View>

      <View style={styles.tabsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}>
          {LEADERBOARD_TABS.map((tab) => {
            const active = tab.type === type;
            return (
              <Pressable
                key={tab.type}
                onPress={() => setType(tab.type)}
                style={[styles.tabChip, active && styles.tabChipActive]}>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {renderBody()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  backBtn: {
    paddingRight: Spacing.xs,
  },
  header: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textSubtle,
    fontSize: 13,
    marginTop: 2,
  },
  // Bound the bar height so the horizontal ScrollView can't stretch its chips
  // to fill the column's leftover vertical space.
  tabsContainer: {
    height: 48,
    marginTop: Spacing.lg,
  },
  tabsContent: {
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
  },
  tabChip: {
    height: 40,
    paddingHorizontal: 18,
    marginRight: 10,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSubtle,
  },
  tabTextActive: {
    color: Colors.darkBrown,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  stateBox: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
    gap: Spacing.lg,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 15,
    textAlign: 'center',
  },
  emptyText: {
    color: Colors.textSubtle,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  retry: {
    marginTop: Spacing.sm,
  },
  list: {
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  rowMe: {
    borderColor: Colors.primary,
  },
  rankPill: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankPillTop: {
    backgroundColor: Colors.primary,
  },
  rankText: {
    color: Colors.accent,
    fontSize: 14,
    fontWeight: '800',
  },
  rankTextTop: {
    color: Colors.darkBrown,
  },
  rowBody: {
    flex: 1,
  },
  rowName: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  rowSub: {
    color: Colors.textSubtle,
    fontSize: 12,
  },
  rowValue: {
    color: Colors.primarySoft,
    fontSize: 14,
    fontWeight: '700',
  },
  youTag: {
    color: Colors.darkBrown,
    backgroundColor: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
    overflow: 'hidden',
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
});
