import type { AlarmSoundKey, AlarmSoundPreset } from '@/types/api';

export const DEFAULT_ALARM_SOUND_KEY: AlarmSoundKey = 'default';

/**
 * Local fallback metadata. Used directly when GET /api/alarm-sounds fails,
 * and as display labels everywhere a soundKey needs a human name.
 */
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

/**
 * Static require() mapping. React Native cannot resolve dynamic require paths,
 * so every preset asset is listed explicitly. `default` reuses the existing
 * alarm.wav so old behaviour is unchanged.
 */
export const ALARM_SOUND_ASSETS: Record<AlarmSoundKey, number> = {
  default: require('../../assets/sounds/alarm.wav'),
  classic: require('../../assets/sounds/classic.wav'),
  digital: require('../../assets/sounds/digital.wav'),
  morning: require('../../assets/sounds/morning.wav'),
  emergency: require('../../assets/sounds/emergency.wav'),
};

/** Resolve a soundKey to its bundled asset, falling back to default. */
export function resolveAlarmSoundAsset(soundKey?: AlarmSoundKey): number {
  return ALARM_SOUND_ASSETS[soundKey ?? 'default'] ?? ALARM_SOUND_ASSETS.default;
}
