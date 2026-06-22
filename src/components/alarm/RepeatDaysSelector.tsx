import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import type { RepeatDay } from '@/types/alarm';

type RepeatDaysSelectorProps = {
  value: RepeatDay[];
  onChange: (days: RepeatDay[]) => void;
};

// Index 0 = Sunday ... 6 = Saturday
const DAYS: { day: RepeatDay; label: string }[] = [
  { day: 0, label: 'S' },
  { day: 1, label: 'M' },
  { day: 2, label: 'T' },
  { day: 3, label: 'W' },
  { day: 4, label: 'T' },
  { day: 5, label: 'F' },
  { day: 6, label: 'S' },
];

export function RepeatDaysSelector({ value, onChange }: RepeatDaysSelectorProps) {
  const toggle = (day: RepeatDay) => {
    if (value.includes(day)) {
      onChange(value.filter((d) => d !== day));
    } else {
      onChange([...value, day].sort((a, b) => a - b) as RepeatDay[]);
    }
  };

  return (
    <View style={styles.row}>
      {DAYS.map(({ day, label }) => {
        const selected = value.includes(day);
        return (
          <Pressable
            key={day}
            onPress={() => toggle(day)}
            style={[styles.dot, selected ? styles.dotSelected : styles.dotUnselected]}>
            <Text style={[styles.label, selected ? styles.labelSelected : styles.labelUnselected]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  dot: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotSelected: {
    backgroundColor: Colors.primary,
  },
  dotUnselected: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  labelSelected: {
    color: Colors.darkBrown,
  },
  labelUnselected: {
    color: Colors.textMuted,
  },
});
