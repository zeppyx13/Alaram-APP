import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlarmCard } from '@/components/alarm/AlarmCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Alarm } from '@/types/alarm';

const DUMMY_ALARMS: Alarm[] = [
  {
    id: 1,
    label: 'Alarm Pagi',
    time: '07:30',
    targetObject: 'bottle',
    targetObjectName: 'Botol Minum',
    targetObjectEmoji: '🍶',
    isActive: true,
    repeatDays: [1, 2, 3, 4, 5],
  },
  {
    id: 2,
    label: 'Bangun Kuliah',
    time: '05:45',
    targetObject: 'book',
    targetObjectName: 'Buku',
    targetObjectEmoji: '📖',
    isActive: false,
    repeatDays: [],
  },
];

export default function HomeScreen() {
  const [alarms, setAlarms] = useState<Alarm[]>(DUMMY_ALARMS);

  const nextAlarm = useMemo(() => {
    return alarms
      .filter((a) => a.isActive)
      .sort((a, b) => a.time.localeCompare(b.time))[0];
  }, [alarms]);

  const toggleAlarm = (id: number, value: boolean) => {
    setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, isActive: value } : a)));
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
            <Text style={styles.addButtonText}>+</Text>
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {alarms.length === 0 ? (
          <EmptyState
            icon="⏰"
            title="Belum ada alarm"
            description="Tambah alarm pertama dan pilih objek yang harus discan untuk mematikannya."
            actionTitle="Buat Alarm"
            onActionPress={() => router.push('/create-alarm')}
          />
        ) : (
          <>
            <View style={styles.nextCard}>
              <Text style={styles.nextLabel}>Next alarm</Text>
              <Text style={styles.nextTime}>{nextAlarm ? nextAlarm.time : '--:--'}</Text>
              <Text style={styles.nextMeta}>
                {nextAlarm
                  ? `${nextAlarm.label} · scan ${nextAlarm.targetObjectName}`
                  : 'Tidak ada alarm aktif'}
              </Text>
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
                  onToggle={(value) => toggleAlarm(alarm.id, value)}
                />
              ))}
            </View>
          </>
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
  addButtonText: {
    color: Colors.primary,
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '500',
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
  },
  nextCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  nextLabel: {
    color: Colors.textSubtle,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  nextTime: {
    color: Colors.primarySoft,
    fontSize: 64,
    fontWeight: '700',
    marginTop: Spacing.xs,
  },
  nextMeta: {
    color: Colors.textSubtle,
    fontSize: 15,
    marginTop: Spacing.sm,
  },
  list: {
    gap: Spacing.lg,
  },
});
