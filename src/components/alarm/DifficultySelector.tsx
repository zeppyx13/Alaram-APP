import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import type { DifficultyLevel } from '@/types/alarm';

type Option = {
  level: DifficultyLevel;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
};

// All difficulties are free to select. Pro only affects Skip / Emergency Dismiss.
const OPTIONS: Option[] = [
  { level: 1, title: 'Normal', subtitle: 'Scan objek saja', icon: 'radio-button-on' },
  { level: 2, title: 'Focus', subtitle: 'Scan objek + 1 soal matematika', icon: 'bulb-outline' },
  { level: 3, title: 'Hardcore', subtitle: 'Scan objek + 3 soal sulit', icon: 'flame-outline' },
  {
    level: 4,
    title: 'Impossible Nightmare',
    subtitle: 'Scan objek + 6 soal. Untuk para legend 😈',
    icon: 'skull-outline',
  },
];

type Props = {
  value: DifficultyLevel;
  onChange: (level: DifficultyLevel) => void;
};

export function DifficultySelector({ value, onChange }: Props) {
  return (
    <View style={styles.list}>
      {OPTIONS.map((opt) => {
        const selected = value === opt.level;
        return (
          <Pressable
            key={opt.level}
            onPress={() => onChange(opt.level)}
            style={[styles.row, selected && styles.rowSelected]}>
            <Ionicons name={opt.icon} size={22} color={selected ? Colors.primary : Colors.textMuted} />
            <View style={styles.body}>
              <View style={styles.titleRow}>
                <Text style={[styles.title, selected && styles.titleSelected]}>{opt.title}</Text>
              </View>
              <Text style={styles.subtitle}>{opt.subtitle}</Text>
            </View>
            <Ionicons
              name={selected ? 'checkmark-circle' : 'ellipse-outline'}
              size={20}
              color={selected ? Colors.primary : Colors.border}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  rowSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceSoft,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    color: Colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
  titleSelected: {
    color: Colors.text,
  },
  subtitle: {
    color: Colors.textSubtle,
    fontSize: 12,
  },
});
