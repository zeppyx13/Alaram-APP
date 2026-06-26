import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlarmCard } from '@/components/alarm/AlarmCard';
import { AppButton } from '@/components/ui/AppButton';
import { useDialog } from '@/components/ui/AppDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAlarms } from '@/hooks/use-alarms';
import { isNativeAlarmSupported, scheduleNativeAlarm } from '@/native/native-alarm';

export default function HomeScreen() {
  const { alarms, loading, error, fetchAlarms, deleteExistingAlarm, toggleAlarm } = useAlarms();
  const { alert: showAlert, confirm } = useDialog();

  useFocusEffect(
    useCallback(() => {
      fetchAlarms();
    }, [fetchAlarms]),
  );

  const nextAlarm = useMemo(() => {
    const active = alarms.filter((a) => a.isActive);
    if (active.length === 0) return undefined;

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    // Minutes until the alarm next fires; if its time already passed today, wrap to tomorrow.
    const minutesUntil = (time: string) => {
      const [h, m] = time.split(':').map(Number);
      const diff = h * 60 + m - nowMinutes;
      return diff < 0 ? diff + 24 * 60 : diff;
    };

    return [...active].sort((a, b) => minutesUntil(a.time) - minutesUntil(b.time))[0];
  }, [alarms]);

  const handleToggle = async (id: number, value: boolean) => {
    try {
      await toggleAlarm(id, value);
    } catch (err) {
      showAlert({
        title: 'Gagal',
        message: err instanceof Error ? err.message : 'Gagal mengubah status alarm',
      });
    }
  };

  const handleDelete = async (id: number, label: string) => {
    const ok = await confirm({
      title: 'Hapus alarm',
      message: `Hapus "${label}"?`,
      confirmText: 'Hapus',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteExistingAlarm(id);
    } catch {
      showAlert({ title: 'Gagal', message: 'Gagal menghapus alarm' });
    }
  };

  // DEV: Test native alarm scheduling in 60 seconds
  const handleTestNativeAlarm = async () => {
    if (!isNativeAlarmSupported()) {
      Alert.alert('Native Alarm', 'NativeAlarmModule is NOT available. Rebuild native app first.');
      return;
    }
    const triggerAt = Date.now() + 60_000;
    const triggerDate = new Date(triggerAt);
    const timeStr = `${String(triggerDate.getHours()).padStart(2, '0')}:${String(triggerDate.getMinutes()).padStart(2, '0')}`;
    try {
      const res = await scheduleNativeAlarm({
        alarmId: 'dev-test-' + Date.now(),
        label: 'DEV Test Alarm',
        time: timeStr,
        isActive: true,
        repeatDays: [],
        nextTriggerAt: triggerAt,
        difficultyLevel: 1,
        soundKey: 'default',
        customSoundId: null,
        customSoundUrl: null,
        targetCandidates: [{ cocoLabel: 'bottle', nameId: 'Botol Minum', icon: 'water-outline' }],
        fallbackTarget: { cocoLabel: 'bottle', nameId: 'Botol Minum', icon: 'water-outline' },
      });
      Alert.alert(
        '✅ Native Alarm Scheduled',
        `Alarm in 60s at ${timeStr}\nnextTriggerAt=${res.nextTriggerAt}\n\nRun:\nadb shell dumpsys alarm | findstr NativeAlarm\n\nto verify.`,
      );
    } catch (err) {
      Alert.alert(
        '❌ Native Schedule Failed',
        err instanceof Error ? err.message : String(err),
      );
    }
  };

  const renderBody = () => {
    if (loading && alarms.length === 0) {
      return (
        <View style={styles.stateBox}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      );
    }

    if (error && alarms.length === 0) {
      return (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>{error}</Text>
          <View style={styles.retry}>
            <AppButton title="Coba lagi" onPress={fetchAlarms} fullWidth={false} />
          </View>
        </View>
      );
    }

    if (alarms.length === 0) {
      return (
        <EmptyState
          icon={<Ionicons name="alarm" size={48} color={Colors.primary} />}
          title="Belum ada alarm"
          description="Tambah alarm pertama. Objek scan dipilih acak saat alarm berbunyi."
          actionTitle="Buat Alarm"
          onActionPress={() => router.push('/create-alarm')}
        />
      );
    }

    return (
      <>
        <View style={styles.nextCard}>
          <Text style={styles.nextLabel}>Next alarm</Text>
          <Text style={styles.nextTime}>{nextAlarm ? nextAlarm.time : '--:--'}</Text>
          {nextAlarm ? (
            <Text style={styles.nextMeta}>
              {nextAlarm.label} · scan{' '}
              <Ionicons name="dice-outline" size={14} color={Colors.surface} />random target
            </Text>
          ) : (
            <Text style={styles.nextMeta}>Tidak ada alarm aktif</Text>
          )}
        </View>

        <View style={styles.list}>
          {alarms.map((alarm) => (
            <AlarmCard
              key={alarm.id}
              alarm={alarm}
              onPress={() =>
                router.push({
                  pathname: '/edit-alarm/[id]',
                  params: { id: String(alarm.id) },
                })
              }
              onToggle={(value) => handleToggle(alarm.id, value)}
              onLongPress={() => handleDelete(alarm.id, alarm.label)}
            />
          ))}
        </View>
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="SnapWake"
        subtitle="Scan the object, smash the sleepiness. and wake up! dont to be lazy"
        right={
          <Pressable
            style={styles.addButton}
            onPress={() => router.push('/create-alarm')}
            accessibilityLabel="Buat alarm">
            <Ionicons name="add" size={26} color={Colors.primary} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {renderBody()}

        {/* DEV-only: Native Alarm Debug Panel */}
        {__DEV__ && Platform.OS === 'android' && (
          <View style={styles.devPanel}>
            <Text style={styles.devTitle}>🔧 DEV: Native Alarm Debug</Text>
            <Text style={styles.devStatus}>
              Module: {isNativeAlarmSupported() ? '✅ Available' : '❌ Missing'}
            </Text>
            <Pressable style={styles.devButton} onPress={handleTestNativeAlarm}>
              <Text style={styles.devButtonText}>⏰ Schedule Test Alarm (60s)</Text>
            </Pressable>
          </View>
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
  addButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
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
  nextCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  nextLabel: {
    color: Colors.surface,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  nextTime: {
    color: Colors.surface,
    fontSize: 64,
    fontWeight: '900',
    marginTop: Spacing.xs,
  },
  nextMeta: {
    color: Colors.surface,
    fontSize: 15,
    fontWeight: '700',
    marginTop: Spacing.sm,
  },
  list: {
    gap: Spacing.lg,
  },
  devPanel: {
    marginTop: Spacing.xxl,
    padding: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#FF9800',
    gap: Spacing.sm,
  },
  devTitle: {
    color: '#FF9800',
    fontSize: 14,
    fontWeight: '700',
  },
  devStatus: {
    color: Colors.primarySoft,
    fontSize: 13,
  },
  devButton: {
    backgroundColor: '#FF9800',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  devButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '700',
  },
});
