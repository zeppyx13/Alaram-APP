import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { getAlarmSoundDisplayName } from '@/constants/alarm-sounds';
import { getObjectIcon } from '@/constants/objects';
import { Colors, Radius, Shadows, Spacing } from '@/constants/theme';
import type { Alarm } from '@/types/alarm';
import type { CustomAlarmSound } from '@/types/api';

type AlarmCardProps = {
  alarm: Alarm;
  onPress?: () => void;
  onLongPress?: () => void;
  onToggle?: (value: boolean) => void;
  customSounds?: CustomAlarmSound[];
};

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getDifficultyMeta(level: number): { label: string; icon: keyof typeof Ionicons.glyphMap } {
  if (level >= 4) return { label: 'Impossible Nightmare', icon: 'skull-outline' };
  if (level === 3) return { label: 'Hardcore', icon: 'flame-outline' };
  if (level === 2) return { label: 'Focus', icon: 'bulb-outline' };
  return { label: 'Normal', icon: 'radio-button-on' };
}

function formatRepeat(days: number[]) {
  if (days.length === 0) return 'Once';
  if (days.length === 7) return 'Every day';
  return [...days]
    .sort((a, b) => a - b)
    .map((d) => DAY_LABELS[d])
    .join(' ');
}

export function AlarmCard({ alarm, onPress, onLongPress, onToggle, customSounds }: AlarmCardProps) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.main}>
        <Text style={[styles.time, !alarm.isActive && styles.inactive]}>{alarm.time}</Text>
        <Text style={[styles.label, !alarm.isActive && styles.inactive]}>{alarm.label}</Text>
        <View style={[styles.metaRow, !alarm.isActive && styles.inactive]}>
          <Ionicons
            name={getObjectIcon(alarm.targetObject)}
            size={14}
            color={Colors.textMuted}
          />
          <Text style={styles.target}>
            {alarm.targetObject === 'random'
              ? 'Random target'
              : (alarm.targetObjectName ?? alarm.targetObject)}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="musical-notes-outline" size={13} color={Colors.textSubtle} />
          <Text style={styles.soundText}>
            {getAlarmSoundDisplayName(alarm.soundKey, alarm.customSoundId, customSounds)}
          </Text>
        </View>
        <View style={styles.bottomRow}>
          <Text style={styles.repeat}>{formatRepeat(alarm.repeatDays)}</Text>
          <View style={styles.diffBadge}>
            <Ionicons
              name={getDifficultyMeta(alarm.difficultyLevel).icon}
              size={11}
              color={Colors.accent}
            />
            <Text style={styles.diffText}>{getDifficultyMeta(alarm.difficultyLevel).label}</Text>
          </View>
        </View>
      </View>

      <Switch
        value={alarm.isActive}
        onValueChange={onToggle}
        trackColor={{ false: Colors.surfaceSoft, true: Colors.accent }}
        thumbColor={alarm.isActive ? Colors.primarySoft : Colors.textSubtle}
        ios_backgroundColor={Colors.surfaceSoft}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    gap: Spacing.lg,
    ...Shadows.card,
  },
  pressed: {
    opacity: 0.85,
  },
  main: {
    flex: 1,
    gap: Spacing.xs,
  },
  time: {
    color: Colors.text,
    fontSize: 40,
    fontWeight: '700',
  },
  label: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  target: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  soundText: {
    color: Colors.textSubtle,
    fontSize: 13,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  repeat: {
    color: Colors.textSubtle,
    fontSize: 13,
  },
  diffBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  diffText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '600',
  },
  inactive: {
    opacity: 0.45,
  },
});
