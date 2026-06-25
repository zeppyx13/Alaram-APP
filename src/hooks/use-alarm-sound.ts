import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { resolveAlarmSoundAsset } from '@/constants/alarm-sounds';
import type { AlarmSoundKey } from '@/types/alarm';
import { normalizeSoundKey } from '@/utils/alarm';

// Build a looping player for a sound, falling back to default if its asset fails.
function buildLoopingPlayer(soundKey: AlarmSoundKey): AudioPlayer | null {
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

/**
 * Plays a looping alarm tone selected by soundKey. Defaults to "default"
 * (assets/sounds/alarm.wav) so existing call sites that call playAlarm()
 * with no argument keep working exactly as before.
 */
export function useAlarmSound() {
  const playerRef = useRef<AudioPlayer | null>(null);
  const currentKeyRef = useRef<AlarmSoundKey | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    return () => {
      try {
        playerRef.current?.remove();
      } catch {
        // ignore
      }
      playerRef.current = null;
      currentKeyRef.current = null;
    };
  }, []);

  // (Re)create the looping player only when the requested sound changes.
  const ensurePlayer = useCallback((soundKey: AlarmSoundKey): AudioPlayer | null => {
    if (playerRef.current && currentKeyRef.current === soundKey) {
      return playerRef.current;
    }
    try {
      playerRef.current?.remove();
    } catch {
      // ignore
    }
    const player = buildLoopingPlayer(soundKey);
    playerRef.current = player;
    currentKeyRef.current = player ? soundKey : null;
    return player;
  }, []);

  const playAlarm = useCallback(
    (soundKey?: AlarmSoundKey) => {
      const key = normalizeSoundKey(soundKey);
      const player = ensurePlayer(key);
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
