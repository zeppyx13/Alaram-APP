import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlarmForm } from '@/components/alarm/AlarmForm';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Colors, Spacing } from '@/constants/theme';
import type { AlarmFormValues } from '@/types/alarm';

export default function CreateAlarmScreen() {
  const handleSubmit = (values: AlarmFormValues) => {
    // UI-only phase: no backend, no scheduling.
    console.log('Create alarm:', values);
    router.back();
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

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View>
          <AlarmForm submitLabel="Simpan Alarm" onSubmit={handleSubmit} />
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
  cancel: {
    color: Colors.primary,
    fontSize: 16,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
});
