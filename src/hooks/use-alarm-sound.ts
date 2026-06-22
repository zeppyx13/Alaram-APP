import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

// Local alarm tone. Synthesized beep bundled in the repo (no external download).
// If you replace it, keep the same path or update the require below.
let alarmSource: number | null = null;
try {
  alarmSource = require('../../assets/sounds/alarm.wav');
} catch {
  alarmSource = null;
  console.warn('Alarm sound asset missing at assets/sounds/alarm.wav');
}

export function useAlarmSound() {
  const playerRef = useRef<AudioPlayer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Create the player once; loop it; release on unmount. Defensive if asset missing.
  useEffect(() => {
    if (!alarmSource) return;
    try {
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      const player = createAudioPlayer(alarmSource);
      player.loop = true;
      playerRef.current = player;
    } catch (err) {
      console.warn('Failed to create alarm player', err);
    }
    return () => {
      try {
        playerRef.current?.remove();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, []);

  const playAlarm = useCallback(() => {
    const player = playerRef.current;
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
  }, []);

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
