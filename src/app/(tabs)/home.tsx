import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Shadows, Spacing } from '@/constants/theme';

// Dummy data only — no backend wired up in this UI foundation phase.
const DUMMY_ALARMS = [
  { id: '1', time: '06:30', label: 'Morning run', target: 'cup', enabled: true },
  { id: '2', time: '07:15', label: 'Work', target: 'laptop', enabled: true },
  { id: '3', time: '09:00', label: 'Weekend', target: 'book', enabled: false },
];

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerRow}>
        <Text style={styles.header}>Alarm</Text>
        <Pressable
          style={styles.addButton}
          onPress={() => router.push('/create-alarm')}
          accessibilityLabel="Create alarm">
          <Text style={styles.addButtonText}>+</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.nextAlarmCard}>
          <Text style={styles.nextAlarmLabel}>Next alarm</Text>
          <Text style={styles.nextAlarmTime}>06:30</Text>
          <Text style={styles.nextAlarmMeta}>Tomorrow · scan a cup to dismiss</Text>
        </View>

        <View style={styles.list}>
          {DUMMY_ALARMS.map((alarm) => (
            <Pressable
              key={alarm.id}
              style={styles.alarmRow}
              onPress={() =>
                router.push({ pathname: '/edit-alarm/[id]', params: { id: alarm.id } })
              }>
              <View>
                <Text style={styles.alarmTime}>{alarm.time}</Text>
                <Text style={styles.alarmLabel}>
                  {alarm.label} · {alarm.target}
                </Text>
              </View>
              <View style={[styles.statusDot, alarm.enabled && styles.statusDotOn]} />
            </Pressable>
          ))}
        </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  header: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '700',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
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
  nextAlarmCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  nextAlarmLabel: {
    color: Colors.textSubtle,
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  nextAlarmTime: {
    color: Colors.primarySoft,
    fontSize: 64,
    fontWeight: '700',
    marginTop: Spacing.xs,
  },
  nextAlarmMeta: {
    color: Colors.textSubtle,
    fontSize: 15,
    marginTop: Spacing.sm,
  },
  list: {
    gap: Spacing.md,
  },
  alarmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  alarmTime: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: '600',
  },
  alarmLabel: {
    color: Colors.textSubtle,
    fontSize: 14,
    marginTop: Spacing.xs,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: Radius.pill,
    backgroundColor: Colors.border,
  },
  statusDotOn: {
    backgroundColor: Colors.primary,
  },
});
