import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlarmForm } from '@/components/alarm/AlarmForm';
import { AppButton } from '@/components/ui/AppButton';
import { useDialog } from '@/components/ui/AppDialog';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Colors, Spacing } from '@/constants/theme';
import { deleteAlarm, getAlarmById, updateAlarm } from '@/services/api';
import type { AlarmFormValues, RepeatDay } from '@/types/alarm';
import { getApiErrorMessage } from '@/utils/api-error';
import { normalizeAlarm } from '@/utils/alarm';
import { syncAlarmSchedule, unscheduleAlarm } from '@/utils/alarm-runtime';

export default function EditAlarmScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const alarmId = Number(id);
  const { alert, confirm } = useDialog();

  const [initialValues, setInitialValues] = useState<AlarmFormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const alarm = normalizeAlarm(await getAlarmById(alarmId));
        if (active) {
          setInitialValues({
            label: alarm.label,
            time: alarm.time,
            targetObject: alarm.targetObject,
            targetObjects: alarm.targetObjects ?? [],
            difficultyLevel: alarm.difficultyLevel,
            soundKey: alarm.soundKey,
            customSoundId: alarm.customSoundId ?? null,
            repeatDays: alarm.repeatDays as RepeatDay[],
            isActive: alarm.isActive,
          });
        }
      } catch (err) {
        if (active) setLoadError(getApiErrorMessage(err, 'Gagal memuat alarm'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [alarmId]);

  const handleSubmit = async (values: AlarmFormValues) => {
    setSubmitting(true);
    try {
      const updated = normalizeAlarm(
        await updateAlarm(alarmId, {
          label: values.label,
          time: values.time,
          targetObject: 'random',
          targetObjects: values.targetObjects ?? null,
          difficultyLevel: values.difficultyLevel,
          soundKey: values.soundKey,
          customSoundId: values.customSoundId ?? null,
          repeatDays: values.repeatDays,
          isActive: values.isActive,
        }),
      );
      await syncAlarmSchedule(updated);
      router.replace('/(tabs)/home');
    } catch (err) {
      alert({ title: 'Gagal', message: getApiErrorMessage(err, 'Gagal menyimpan alarm') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: 'Hapus alarm',
      message: 'Yakin ingin menghapus alarm ini?',
      confirmText: 'Hapus',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteAlarm(alarmId);
      await unscheduleAlarm(alarmId);
      router.replace('/(tabs)/home');
    } catch (err) {
      alert({ title: 'Gagal', message: getApiErrorMessage(err, 'Gagal menghapus alarm') });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader
        title="Edit Alarm"
        subtitle="Sesuaikan alarm dan target scan."
        right={
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
        }
      />

      {loading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : loadError ? (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>{loadError}</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <AlarmForm
              mode="edit"
              initialValues={initialValues ?? undefined}
              submitLabel="Simpan Perubahan"
              onSubmit={handleSubmit}
              submitting={submitting}
            />

            <View style={styles.deleteBlock}>
              <AppButton title="Hapus Alarm" variant="danger" onPress={handleDelete} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  cancel: {
    color: Colors.primary,
    fontSize: 16,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  stateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 15,
    textAlign: 'center',
  },
  deleteBlock: {
    marginTop: Spacing.xl,
  },
});
