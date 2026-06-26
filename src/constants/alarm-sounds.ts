import type { AlarmSoundKey, AlarmSoundPreset, CustomAlarmSound } from '@/types/api';

export const DEFAULT_ALARM_SOUND_KEY: AlarmSoundKey = 'default';

export const ALARM_SOUND_PRESETS: AlarmSoundPreset[] = [
  {
    key: 'default',
    name: 'Default Beep',
    description: 'Nada alarm standar ScanWake.',
  },
  {
    key: 'classic',
    name: 'Classic Bell',
    description: 'Nada bel klasik yang tegas.',
  },
  {
    key: 'digital',
    name: 'Digital Alarm',
    description: 'Bunyi digital cepat dan tajam.',
  },
  {
    key: 'morning',
    name: 'Soft Morning',
    description: 'Nada lebih lembut untuk pagi hari.',
  },
  {
    key: 'emergency',
    name: 'Emergency Beep',
    description: 'Nada intens untuk bangun paksa.',
  },
];

export const getAlarmSoundLabel = (soundKey?: string) => {
  const preset = ALARM_SOUND_PRESETS.find((item) => item.key === soundKey);
  return preset?.name ?? 'Default Beep';
};

export function getAlarmSoundDisplayName(
  soundKey: string,
  customSoundId?: string | null,
  customSounds?: CustomAlarmSound[]
): string {
  if (customSoundId && customSounds && customSounds.length > 0) {
    const custom = customSounds.find((sound) => sound.id === customSoundId);
    if (custom) return custom.name || custom.originalName || "Custom Sound";
  }
  return getAlarmSoundLabel(soundKey);
}

export const ALARM_SOUND_ASSETS: Record<AlarmSoundKey, number> = {
  default: require('../../assets/sounds/alarm.wav'),
  classic: require('../../assets/sounds/classic.wav'),
  digital: require('../../assets/sounds/digital.wav'),
  morning: require('../../assets/sounds/morning.wav'),
  emergency: require('../../assets/sounds/emergency.wav'),
};

export function resolveAlarmSoundAsset(soundKey?: AlarmSoundKey): number {
  return ALARM_SOUND_ASSETS[soundKey ?? 'default'] ?? ALARM_SOUND_ASSETS.default;
}
