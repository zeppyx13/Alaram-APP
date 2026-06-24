import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SCAN_OBJECTS } from '@/constants/objects';
import { Colors, Radius, Spacing } from '@/constants/theme';

type ObjectPickerProps = {
  value: string;
  onChange: (cocoLabel: string) => void;
};

export function ObjectPicker({ value, onChange }: ObjectPickerProps) {
  return (
    <View style={styles.grid}>
      {SCAN_OBJECTS.map((item) => {
        const selected = item.cocoLabel === value;
        return (
          <Pressable
            key={item.cocoLabel}
            onPress={() => onChange(item.cocoLabel)}
            style={[styles.chip, selected ? styles.chipSelected : styles.chipUnselected]}>
            <Ionicons
              name={item.ionIcon}
              size={20}
              color={selected ? Colors.primary : Colors.textMuted}
            />
            <Text
              style={[styles.name, selected ? styles.nameSelected : styles.nameUnselected]}
              numberOfLines={1}>
              {item.nameId}
            </Text>
            {item.isPro ? (
              <View style={styles.proBadge}>
                <Text style={styles.proText}>PRO</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  chip: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  chipSelected: {
    backgroundColor: Colors.surfaceSoft,
    borderColor: Colors.primary,
  },
  chipUnselected: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  name: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  nameSelected: {
    color: Colors.text,
  },
  nameUnselected: {
    color: Colors.textMuted,
  },
  proBadge: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
  },
  proText: {
    color: Colors.darkBrown,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
