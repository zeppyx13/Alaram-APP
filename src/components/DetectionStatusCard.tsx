import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

type DetectionStatusCardProps = {
  status: string;
  matched?: boolean;
};

export function DetectionStatusCard({ status, matched }: DetectionStatusCardProps) {
  return (
    <View style={[styles.card, matched ? styles.matched : null]}>
      <Text style={[styles.text, matched ? styles.matchedText : null]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.overlay,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
  },
  matched: {
    borderColor: Colors.success,
    backgroundColor: 'rgba(143, 214, 163, 0.18)',
  },
  text: {
    color: Colors.primarySoft,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  matchedText: {
    color: Colors.success,
  },
});
