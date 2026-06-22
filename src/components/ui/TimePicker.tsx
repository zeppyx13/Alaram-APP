import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

type TimePickerProps = {
  label: string;
  value: string; // HH:MM
  onChange: (time: string) => void;
  error?: string;
};

function timeToDate(time: string): Date {
  const date = new Date();
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(time);
  if (match) {
    date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  } else {
    date.setHours(7, 0, 0, 0);
  }
  return date;
}

function dateToTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function TimePicker({ label, value, onChange, error }: TimePickerProps) {
  const [show, setShow] = useState(false);

  const handleChange = (event: DateTimePickerEvent, selected?: Date) => {
    // On Android the dialog closes itself; on iOS the spinner stays inline.
    if (Platform.OS !== 'ios') setShow(false);
    if (event.type === 'dismissed' || !selected) return;
    onChange(dateToTime(selected));
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        style={[styles.field, error ? styles.fieldError : null]}
        onPress={() => setShow(true)}>
        <Text style={styles.value}>{value || 'Pilih waktu'}</Text>
        <Text style={styles.hint}>Ubah</Text>
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {show ? (
        <DateTimePicker
          value={timeToDate(value)}
          mode="time"
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'clock'}
          onChange={handleChange}
          themeVariant="dark"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.sm,
  },
  label: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  fieldError: {
    borderColor: Colors.danger,
  },
  value: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 1,
  },
  hint: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  error: {
    color: Colors.danger,
    fontSize: 13,
  },
});
