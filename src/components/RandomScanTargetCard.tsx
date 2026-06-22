import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

/**
 * Non-selectable card shown in Create/Edit Alarm.
 * The scan object is chosen randomly when the alarm rings, so the user
 * never picks one manually.
 */
export function RandomScanTargetCard() {
  return (
    <View style={styles.card}>
      <View style={styles.iconWrap}>
        <Text style={styles.icon}>🎲</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.kicker}>Scan Target</Text>
        <Text style={styles.title}>Random Object</Text>
        <Text style={styles.desc}>
          Sistem akan memilih objek acak saat alarm berbunyi. Kamu harus scan objek tersebut untuk
          mematikan alarm.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.accent,
    padding: Spacing.lg,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 24,
  },
  body: {
    flex: 1,
    gap: Spacing.xs,
  },
  kicker: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.primarySoft,
    fontSize: 18,
    fontWeight: '700',
  },
  desc: {
    color: Colors.accent,
    fontSize: 13,
    lineHeight: 19,
  },
});
