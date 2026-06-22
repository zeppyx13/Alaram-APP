import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlarmForm } from '@/components/alarm/AlarmForm';
import { AppButton } from '@/components/ui/AppButton';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Colors, Spacing } from '@/constants/theme';
import type { AlarmFormValues } from '@/types/alarm';

// Dummy initial values for the UI-only phase. Real data arrives from the API later.
const DUMMY_INITIAL: AlarmFormValues = {
  label: 'Alarm Pagi',
  time: '07:30',
  targetObject: 'random',
  repeatDays: [1, 2, 3, 4, 5],
  isActive: true,
};

export default function EditAlarmScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const handleSubmit = (values: AlarmFormValues) => {
    console.log('Update alarm', id, values);
    router.back();
  };

  const handleDelete = () => {
    console.log('Delete alarm', id);
    router.back();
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

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <AlarmForm
          initialValues={DUMMY_INITIAL}
          submitLabel="Simpan Perubahan"
          onSubmit={handleSubmit}
        />

        <View style={styles.deleteBlock}>
          <AppButton title="Hapus Alarm" variant="danger" onPress={handleDelete} />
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
  deleteBlock: {
    marginTop: Spacing.xl,
  },
});
