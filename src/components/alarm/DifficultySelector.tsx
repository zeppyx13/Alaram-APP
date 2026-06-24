import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import type { DifficultyLevel } from '@/types/alarm';

type Option = {
  level: DifficultyLevel;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  proOnly: boolean;
};

const OPTIONS: Option[] = [
  { level: 1, title: 'Normal', subtitle: 'Scan objek saja', icon: 'radio-button-on', proOnly: false },
  { level: 2, title: 'Focus', subtitle: 'Scan objek + 1 soal matematika', icon: 'bulb-outline', proOnly: false },
  { level: 3, title: 'Hardcore', subtitle: 'Scan objek + 3 soal sulit', icon: 'flame-outline', proOnly: true },
];

type Props = {
  value: DifficultyLevel;
  isPro: boolean;
  onChange: (level: DifficultyLevel) => void;
  onProLocked: () => void;
};

export function DifficultySelector({ value, isPro, onChange, onProLocked }: Props) {
  return (
    <View style={styles.list}>
      {OPTIONS.map((opt) => {
        const selected = value === opt.level;
        const locked = opt.proOnly && !isPro;
        return (
          <Pressable
            key={opt.level}
            onPress={() => (locked ? onProLocked() : onChange(opt.level))}
            style={[styles.row, selected && styles.rowSelected]}>
            <Ionicons name={opt.icon} size={22} color={selected ? Colors.primary : Colors.textMuted} />
            <View style={styles.body}>
              <View style={styles.titleRow}>
                <Text style={[styles.title, selected && styles.titleSelected]}>{opt.title}</Text>
                {opt.proOnly ? (
                  <View style={styles.proBadge}>
                    <Text style={styles.proBadgeText}>PRO</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.subtitle}>{opt.subtitle}</Text>
            </View>
            <Ionicons
              name={selected ? 'checkmark-circle' : locked ? 'lock-closed' : 'ellipse-outline'}
              size={20}
              color={selected ? Colors.primary : locked ? Colors.textSubtle : Colors.border}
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
  proBadge: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
  },
  proBadgeText: {
    color: Colors.darkBrown,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
