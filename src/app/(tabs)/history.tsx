import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useLogs } from '@/hooks/use-logs';
import type { AlarmLog } from '@/types/api';
import { formatDuration } from '@/utils/gamification';

function formatDateTime(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function methodLabel(method: string): string {
  if (method === 'emergency_dismiss') return 'Emergency';
  if (method === 'scan_math') return 'Scan + Math';
  if (method === 'skip') return 'Skip';
  if (method === 'scan') return 'Scan';
  return method;
}

function LogCard({ log }: { log: AlarmLog }) {
  const dismissed = !!log.dismissedAt;
  const hasXp = typeof log.xpEarned === 'number' && log.xpEarned > 0;
  const hasDuration = typeof log.wakeDurationSeconds === 'number';
  const statParts: string[] = [];
  if (hasXp) statParts.push(`+${log.xpEarned} XP`);
  if (hasDuration) statParts.push(formatDuration(log.wakeDurationSeconds));

  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle}>{log.alarm?.label ?? `Alarm #${log.alarmId}`}</Text>
        <View style={[styles.badge, dismissed ? styles.badgeOk : styles.badgePending]}>
          <Text style={styles.badgeText}>{dismissed ? methodLabel(log.method) : 'pending'}</Text>
        </View>
      </View>
      {log.alarm?.time ? <Text style={styles.cardTime}>{log.alarm.time}</Text> : null}
      <Text style={styles.cardMeta}>Berbunyi: {formatDateTime(log.triggeredAt)}</Text>
      {dismissed ? (
        <Text style={styles.cardMeta}>Dimatikan: {formatDateTime(log.dismissedAt)}</Text>
      ) : null}
      {statParts.length > 0 ? (
        <Text style={styles.cardStat}>{statParts.join(' · ')}</Text>
      ) : null}
    </View>
  );
}

export default function HistoryScreen() {
  const { logs, loading, error, fetchLogs } = useLogs();

  useFocusEffect(
    useCallback(() => {
      fetchLogs();
    }, [fetchLogs]),
  );

  const renderBody = () => {
    if (loading && logs.length === 0) {
      return (
        <View style={styles.stateBox}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      );
    }

    if (error && logs.length === 0) {
      return (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>{error}</Text>
          <View style={styles.retry}>
            <AppButton title="Coba lagi" onPress={fetchLogs} fullWidth={false} />
          </View>
        </View>
      );
    }

    if (logs.length === 0) {
      return (
        <EmptyState
          icon={<Ionicons name="time-outline" size={48} color={Colors.primary} />}
          title="Belum ada riwayat"
          description="Riwayat alarm yang berbunyi akan muncul di sini."
        />
      );
    }

    return (
      <View style={styles.list}>
        {logs.map((log) => (
          <LogCard key={log.id} log={log} />
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text style={styles.header}>History</Text>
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
  retry: {
    marginTop: Spacing.sm,
  },
  list: {
    gap: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  cardTime: {
    color: Colors.primarySoft,
    fontSize: 14,
    fontWeight: '600',
  },
  cardMeta: {
    color: Colors.textSubtle,
    fontSize: 13,
  },
  cardStat: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: Spacing.xs,
  },
  badge: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 2,
  },
  badgeOk: {
    backgroundColor: Colors.surfaceSoft,
  },
  badgePending: {
    backgroundColor: Colors.surface,
  },
  badgeText: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
