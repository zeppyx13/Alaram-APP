import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { resolveAlarmSoundAsset } from '@/constants/alarm-sounds';
import type { AlarmSoundKey } from '@/types/alarm';
import { normalizeSoundKey } from '@/utils/alarm';

export type PlayAlarmOptions = {
  soundKey?: AlarmSoundKey | string | null;
  customSoundUrl?: string | null;
};

// Build a looping player for a preset sound, falling back to default on failure.
function buildPresetPlayer(soundKey: AlarmSoundKey): AudioPlayer | null {
  for (const key of soundKey === 'default' ? ['default'] : [soundKey, 'default']) {
    try {
      const player = createAudioPlayer(resolveAlarmSoundAsset(key as AlarmSoundKey));
      player.loop = true;
      return player;
    } catch (err) {
      console.warn(`Failed to create alarm player for "${key}"`, err);
    }
  }
  return null;
}

// Build a looping player from a remote custom sound URL. Returns null on failure
// so the caller can fall back to a preset.
function buildCustomPlayer(url: string): AudioPlayer | null {
  try {
    const player = createAudioPlayer({ uri: url });
    player.loop = true;
    return player;
  } catch (err) {
    console.warn('Failed to create custom alarm player', err);
    return null;
  }
}

export function useAlarmSound() {
  const playerRef = useRef<AudioPlayer | null>(null);
  const currentSourceRef = useRef<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => { });
    return () => {
      try {
        playerRef.current?.remove();
      } catch {
        // ignore
      }
      playerRef.current = null;
      currentSourceRef.current = null;
    };
  }, []);

  const releasePlayer = useCallback(() => {
    try {
      playerRef.current?.remove();
    } catch {
      // ignore
    }
    playerRef.current = null;
    currentSourceRef.current = null;
  }, []);

  // (Re)create the looping player only when the requested source changes. Tries
  // the custom URL first, then falls back to the preset key, then default.
  const ensurePlayer = useCallback(
    (key: AlarmSoundKey, customSoundUrl?: string | null): AudioPlayer | null => {
      const sourceId = customSoundUrl ? `url:${customSoundUrl}` : `key:${key}`;
      if (playerRef.current && currentSourceRef.current === sourceId) {
        return playerRef.current;
      }
      releasePlayer();

      let player: AudioPlayer | null = null;
      if (customSoundUrl) {
        player = buildCustomPlayer(customSoundUrl);
      }
      if (!player) {
        player = buildPresetPlayer(key);
      }

      playerRef.current = player;
      currentSourceRef.current = player ? sourceId : null;
      return player;
    },
    [releasePlayer],
  );

  // Backward compatible: accepts no args, a sound key string, or an options object.
  const playAlarm = useCallback(
    (arg?: AlarmSoundKey | string | null | PlayAlarmOptions) => {
      const options: PlayAlarmOptions =
        arg && typeof arg === 'object' ? arg : { soundKey: arg ?? undefined };
      const key = normalizeSoundKey(options.soundKey);
      const player = ensurePlayer(key, options.customSoundUrl);
      if (!player) {
        console.warn('Cannot play alarm: sound unavailable');
        return;
      }
      try {
        player.seekTo(0);
        player.play();
        setIsPlaying(true);
      } catch (err) {
        console.warn('Failed to play alarm sound', err);
      }
    },
    [ensurePlayer],
  );

  const stopAlarm = useCallback(() => {
    try {
      playerRef.current?.pause();
    } catch (err) {
      console.warn('Failed to stop alarm sound', err);
    }
    setIsPlaying(false);
  }, []);

  return { isPlaying, playAlarm, stopAlarm };
}
