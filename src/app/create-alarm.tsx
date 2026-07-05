import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlarmForm } from '@/components/alarm/AlarmForm';
import { useDialog } from '@/components/ui/AppDialog';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Colors, Spacing } from '@/constants/theme';
import { useAlarms } from '@/hooks/use-alarms';
import type { AlarmFormValues } from '@/types/alarm';
import { getApiErrorMessage } from '@/utils/api-error';
import { maybePromptExactAlarmPermission } from '@/utils/native-alarm-permissions';

export default function CreateAlarmScreen() {
  const { createNewAlarm } = useAlarms();
  const { alert } = useDialog();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (values: AlarmFormValues) => {
    setSubmitting(true);
    try {
      await createNewAlarm({
        label: values.label,
        time: values.time,
        targetObject: 'random',
        targetObjects: values.targetObjects ?? null,
        difficultyLevel: values.difficultyLevel,
        soundKey: values.soundKey,
        customSoundId: values.customSoundId ?? null,
        repeatDays: values.repeatDays,
        isActive: values.isActive,
      });
      // Surface exact-alarm permission so Native Alarm Mode can ring like a real alarm.
      await maybePromptExactAlarmPermission();
      router.replace('/(tabs)/home');
    } catch (err) {
      alert({ title: 'Gagal', message: getApiErrorMessage(err, 'Gagal menyimpan alarm') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader
        title="Create Alarm"
        subtitle="Pilih waktu dan objek yang harus discan."
        right={
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
        }
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View>
            <AlarmForm mode="create" submitLabel="Simpan Alarm" onSubmit={handleSubmit} submitting={submitting} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
});
