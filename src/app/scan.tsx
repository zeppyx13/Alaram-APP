import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/constants/theme';

// Camera + COCO-SSD object detection land in a later phase.
// Do NOT import expo-camera or TensorFlow here yet.
export default function ScanScreen() {
  // Params delivered when an alarm rings. Random target resolved by caller.
  useLocalSearchParams<{
    alarmId?: string;
    targetObject?: string;
    targetName?: string;
    targetEmoji?: string;
  }>();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>Close</Text>
        </Pressable>
        <Text style={styles.header}>Scan Object</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.content}>
        <View style={styles.viewfinder}>
          <Text style={styles.viewfinderTitle}>Scan screen coming soon</Text>
          <Text style={styles.viewfinderText}>
            Random target will appear here when alarm rings.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.backgroundDeep,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  back: {
    color: Colors.primary,
    fontSize: 16,
  },
  header: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  spacer: {
    width: 52,
  },
  content: {
    flex: 1,
    padding: Spacing.xl,
  },
  viewfinder: {
    flex: 1,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  viewfinderTitle: {
    color: Colors.primarySoft,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  viewfinderText: {
    color: Colors.textSubtle,
    fontSize: 15,
    textAlign: 'center',
  },
});
