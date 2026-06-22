import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAlarmSound } from '@/hooks/use-alarm-sound';
import { dismissAlarmLog } from '@/services/api';

// Camera + COCO-SSD object detection land in Phase 5.
// Do NOT import expo-camera or TensorFlow here yet.
export default function ScanScreen() {
  const params = useLocalSearchParams<{
    alarmId?: string;
    logId?: string;
    targetObject?: string;
    targetName?: string;
    targetEmoji?: string;
  }>();

  const { playAlarm, stopAlarm } = useAlarmSound();
  const [dismissing, setDismissing] = useState(false);

  const targetName = params.targetName || params.targetObject || 'Objek';
  const targetEmoji = params.targetEmoji || '🎯';

  // Loop alarm audio while the screen is mounted.
  useEffect(() => {
    playAlarm();
    return () => stopAlarm();
  }, [playAlarm, stopAlarm]);

  const handleSuccess = async () => {
    setDismissing(true);
    stopAlarm();
    const logId = params.logId ? Number(params.logId) : null;
    if (logId) {
      try {
        await dismissAlarmLog(logId, 'scan');
      } catch (err) {
        // Don't block the user if the backend dismiss fails.
        console.warn('dismissAlarmLog failed', err);
      }
    }
    router.replace('/(tabs)/home');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <Text style={styles.kicker}>Alarm berbunyi</Text>
        <Text style={styles.title}>Scan this object</Text>
      </View>

      <View style={styles.center}>
        <View style={styles.targetCard}>
          <Text style={styles.targetEmoji}>{targetEmoji}</Text>
          <Text style={styles.targetName}>{targetName}</Text>
          <Text style={styles.targetHint}>
            Arahkan kamera ke objek ini untuk mematikan alarm.
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Text style={styles.devNote}>Mode pengembangan — kamera asli menyusul (Phase 5).</Text>
        <AppButton
          title={dismissing ? 'Mematikan...' : 'Simulate Scan Success'}
          onPress={handleSuccess}
          disabled={dismissing}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.backgroundDeep,
    paddingHorizontal: Spacing.xl,
  },
  top: {
    paddingTop: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  kicker: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.primarySoft,
    fontSize: 26,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetCard: {
    alignSelf: 'stretch',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.accent,
    paddingVertical: Spacing.xxxl,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  targetEmoji: {
    fontSize: 96,
  },
  targetName: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  targetHint: {
    color: Colors.textSubtle,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  actions: {
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  devNote: {
    color: Colors.textSubtle,
    fontSize: 12,
    textAlign: 'center',
  },
});
