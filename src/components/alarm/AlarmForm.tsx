import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { RandomScanTargetCard } from '@/components/RandomScanTargetCard';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { TimePicker } from '@/components/ui/TimePicker';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { AlarmFormValues, RepeatDay } from '@/types/alarm';

import { RepeatDaysSelector } from './RepeatDaysSelector';

type AlarmFormProps = {
  initialValues?: Partial<AlarmFormValues>;
  submitLabel: string;
  onSubmit: (values: AlarmFormValues) => void;
  submitting?: boolean;
};

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

type FormErrors = {
  label?: string;
  time?: string;
};

export function AlarmForm({ initialValues, submitLabel, onSubmit, submitting }: AlarmFormProps) {
  const [label, setLabel] = useState(initialValues?.label ?? '');
  const [time, setTime] = useState(initialValues?.time ?? '');
  const [repeatDays, setRepeatDays] = useState<RepeatDay[]>(initialValues?.repeatDays ?? []);
  const [isActive, setIsActive] = useState(initialValues?.isActive ?? true);
  const [errors, setErrors] = useState<FormErrors>({});

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!label.trim()) next.label = 'Label wajib diisi.';
    if (!time.trim()) {
      next.time = 'Waktu wajib diisi.';
    } else if (!TIME_PATTERN.test(time.trim())) {
      next.time = 'Format waktu harus HH:MM (contoh 07:30).';
    }
    return next;
  };

  const handleSubmit = () => {
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      label: label.trim(),
      time: time.trim(),
      // Target is chosen randomly when the alarm rings, not at creation.
      targetObject: 'random',
      repeatDays,
      isActive,
    });
  };

  return (
    <View style={styles.form}>
      <AppInput
        label="Label"
        value={label}
        onChangeText={setLabel}
        placeholder="Alarm Pagi"
        error={errors.label}
      />

      <TimePicker label="Waktu" value={time} onChange={setTime} error={errors.time} />

      <View style={styles.section}>
        <RandomScanTargetCard />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Ulangi</Text>
        <RepeatDaysSelector value={repeatDays} onChange={setRepeatDays} />
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.sectionLabel}>Aktif</Text>
        <Switch
          value={isActive}
          onValueChange={setIsActive}
          trackColor={{ false: Colors.surfaceSoft, true: Colors.accent }}
          thumbColor={isActive ? Colors.primarySoft : Colors.textSubtle}
          ios_backgroundColor={Colors.surfaceSoft}
        />
      </View>

      <View style={styles.submit}>
        <AppButton
          title={submitting ? 'Menyimpan...' : submitLabel}
          onPress={handleSubmit}
          disabled={submitting}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: Spacing.xl,
  },
  section: {
    gap: Spacing.md,
  },
  sectionLabel: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  submit: {
    marginTop: Spacing.sm,
  },
});
