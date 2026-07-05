import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { useDialog } from '@/components/ui/AppDialog';
import { AppInput } from '@/components/ui/AppInput';
import { TimePicker } from '@/components/ui/TimePicker';
import { ALARM_SOUND_PRESETS, getAlarmSoundDisplayName } from '@/constants/alarm-sounds';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useScanObjects } from '@/hooks/use-scan-objects';
import { getAlarmSounds, getCustomAlarmSounds } from '@/services/api';
import type { AlarmFormValues, AlarmSoundKey, DifficultyLevel, RepeatDay } from '@/types/alarm';
import type { AlarmSoundPreset, CustomAlarmSound } from '@/types/api';
import { getSelectedSummary } from '@/utils/scan-target';

import { AlarmSoundSelector } from './AlarmSoundSelector';
import { DifficultySelector } from './DifficultySelector';
import { RepeatDaysSelector } from './RepeatDaysSelector';
import { ScanTargetSelector } from './ScanTargetSelector';

type AlarmFormProps = {
  initialValues?: Partial<AlarmFormValues>;
  submitLabel: string;
  onSubmit: (values: AlarmFormValues) => void;
  submitting?: boolean;
  mode?: 'create' | 'edit';
};

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const pad2 = (n: number) => String(n).padStart(2, '0');

function currentTimeString(): string {
  const now = new Date();
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

type FormErrors = {
  label?: string;
  time?: string;
};

export function AlarmForm({
  initialValues,
  submitLabel,
  onSubmit,
  submitting,
  mode = 'create',
}: AlarmFormProps) {
  const { user } = useAuth();
  const isPro = Boolean(user?.isPro);
  const { alert } = useDialog();
  const { objects, loading: objectsLoading, error: objectsError, refetch } = useScanObjects();

  const isCreate = mode === 'create';
  const [label, setLabel] = useState(initialValues?.label ?? '');
  // Create defaults to the device's current time; edit keeps the saved time.
  const [time, setTime] = useState(initialValues?.time ?? (isCreate ? currentTimeString() : ''));
  const [useCurrentTime, setUseCurrentTime] = useState(isCreate);
  const [repeatDays, setRepeatDays] = useState<RepeatDay[]>(initialValues?.repeatDays ?? []);
  const [isActive, setIsActive] = useState(initialValues?.isActive ?? true);
  const [targetObjects, setTargetObjects] = useState<string[]>(initialValues?.targetObjects ?? []);
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>(
    initialValues?.difficultyLevel ?? 1,
  );
  const [soundKey, setSoundKey] = useState<AlarmSoundKey>(initialValues?.soundKey ?? 'default');
  const [customSoundId, setCustomSoundId] = useState<string | null>(
    initialValues?.customSoundId ?? null,
  );
  const [soundPresets, setSoundPresets] = useState<AlarmSoundPreset[]>(ALARM_SOUND_PRESETS);
  const [customSounds, setCustomSounds] = useState<CustomAlarmSound[]>([]);
  const [selectorVisible, setSelectorVisible] = useState(false);
  const [soundSelectorVisible, setSoundSelectorVisible] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  // Load preset list from backend; falls back to bundled metadata on failure.
  useEffect(() => {
    let active = true;
    getAlarmSounds()
      .then((presets) => {
        if (active && presets.length > 0) setSoundPresets(presets);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  // Pro only: load custom sounds so the card can show the selected sound's name.
  useEffect(() => {
    if (!isPro) return;
    let active = true;
    getCustomAlarmSounds()
      .then((sounds) => {
        if (active) setCustomSounds(sounds);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [isPro]);

  // Free users keep random behaviour; their pool is always ignored.
  const customActive = isPro && targetObjects.length > 0;

  const soundCardTitle = getAlarmSoundDisplayName(soundKey, customSoundId, customSounds);
  const soundCardDesc = customSoundId
    ? 'Custom Sound'
    : 'Ketuk untuk memilih dan mendengarkan preview.';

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

  const openTargetSelector = () => {
    if (!isPro) {
      alert({
        title: 'Fitur Pro',
        message:
          'Custom scan target hanya tersedia untuk akun Pro. Akun gratis tetap bisa membuat alarm tanpa batas dengan target random.',
      });
      return;
    }
    setSelectorVisible(true);
  };

  const handleToggleCurrentTime = (val: boolean) => {
    setUseCurrentTime(val);
    if (val) setTime(currentTimeString());
  };

  // Manual scroll means the user picked a custom time.
  const handleUserScroll = () => {
    if (useCurrentTime) setUseCurrentTime(false);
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
      targetObjects: customActive ? targetObjects : null,
      difficultyLevel,
      soundKey,
      customSoundId: isPro ? customSoundId : null,
      repeatDays,
      isActive,
    });
  };

  return (
    <View style={styles.form}>

      <TimePicker
        label="Waktu"
        value={time}
        onChange={setTime}
        error={errors.time}
        onUserScroll={handleUserScroll}
      />

      <View style={styles.switchRow}>
        <View style={styles.switchLabelRow}>
          <Text style={styles.sectionLabel}>Gunakan jam saat ini</Text>
          {useCurrentTime ? (
            <Pressable
              onPress={() => setTime(currentTimeString())}
              hitSlop={8}
              android_ripple={{ color: Colors.surfaceSoft, borderless: true }}>
              <Ionicons name="refresh" size={18} color={Colors.accent} />
            </Pressable>
          ) : null}
        </View>
        <Switch
          value={useCurrentTime}
          onValueChange={handleToggleCurrentTime}
          trackColor={{ false: Colors.surfaceSoft, true: Colors.accent }}
          thumbColor={useCurrentTime ? Colors.primarySoft : Colors.textSubtle}
          ios_backgroundColor={Colors.surfaceSoft}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Ulangi</Text>
        <RepeatDaysSelector value={repeatDays} onChange={setRepeatDays} />
      </View>

      <AppInput
        label="Label"
        value={label}
        onChangeText={setLabel}
        placeholder="Alarm Pagi"
        error={errors.label}
      />

      <View style={styles.section}>
        <Pressable
          style={styles.card}
          onPress={openTargetSelector}
          android_ripple={{ color: Colors.surfaceSoft }}>
          <View style={styles.iconWrap}>
            <Ionicons
              name={customActive ? 'list' : 'dice-outline'}
              size={24}
              color={Colors.primarySoft}
            />
          </View>
          <View style={styles.cardBody}>
            <View style={styles.cardTitleRow}>
              <Text style={styles.kicker}>Scan Target</Text>
              <View style={[styles.badge, isPro ? styles.badgePro : styles.badgeFree]}>
                <Text style={styles.badgeText}>{isPro ? 'PRO' : 'FREE'}</Text>
              </View>
            </View>
            <Text style={styles.cardTitle}>{customActive ? 'Custom Pool' : 'Random Object'}</Text>
            <Text style={styles.cardDesc}>
              {customActive
                ? getSelectedSummary(objects, targetObjects)
                : isPro
                  ? 'Ketuk untuk memilih objek tertentu, atau biarkan acak.'
                  : 'Sistem akan memilih objek acak saat alarm berbunyi.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.textSubtle} />
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Tingkat Kesulitan</Text>
        <DifficultySelector value={difficultyLevel} onChange={setDifficultyLevel} />
      </View>

      <View style={styles.section}>
        <Pressable
          style={styles.card}
          onPress={() => setSoundSelectorVisible(true)}
          android_ripple={{ color: Colors.surfaceSoft }}>
          <View style={styles.iconWrap}>
            <Ionicons name="musical-notes" size={24} color={Colors.primarySoft} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.kicker}>Alarm Sound</Text>
            <Text style={styles.cardTitle}>{soundCardTitle}</Text>
            <Text style={styles.cardDesc}>{soundCardDesc}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.textSubtle} />
        </Pressable>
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

      <ScanTargetSelector
        visible={selectorVisible}
        objects={objects}
        loading={objectsLoading}
        error={objectsError}
        onRetry={refetch}
        selectedLabels={targetObjects}
        onClose={() => setSelectorVisible(false)}
        onSave={(labels) => {
          setTargetObjects(labels);
          setSelectorVisible(false);
        }}
      />

      <AlarmSoundSelector
        visible={soundSelectorVisible}
        presets={soundPresets}
        selectedKey={soundKey}
        selectedCustomSoundId={customSoundId}
        isPro={isPro}
        onClose={() => setSoundSelectorVisible(false)}
        onSave={({ soundKey: key, customSoundId: nextCustomId }) => {
          setSoundKey(key);
          setCustomSoundId(nextCustomId);
          setSoundSelectorVisible(false);
          // Keep the local list fresh so the card shows the right name after upload.
          if (nextCustomId && isPro) getCustomAlarmSounds().then(setCustomSounds).catch(() => { });
        }}
      />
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
  card: {
    flexDirection: 'row',
    alignItems: 'center',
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
  cardBody: {
    flex: 1,
    gap: Spacing.xs,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  kicker: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  badge: {
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
  },
  badgePro: {
    backgroundColor: Colors.primary,
  },
  badgeFree: {
    backgroundColor: Colors.accent,
  },
  badgeText: {
    color: Colors.darkBrown,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cardTitle: {
    color: Colors.primarySoft,
    fontSize: 18,
    fontWeight: '700',
  },
  cardDesc: {
    color: Colors.accent,
    fontSize: 13,
    lineHeight: 19,
  },
  switchLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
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
