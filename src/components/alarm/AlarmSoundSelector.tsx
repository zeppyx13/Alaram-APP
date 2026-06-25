import { Ionicons } from '@expo/vector-icons';
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import {
  ALARM_SOUND_PRESETS,
  resolveAlarmSoundAsset,
} from '@/constants/alarm-sounds';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { AlarmSoundKey, AlarmSoundPreset } from '@/types/api';

type Props = {
  visible: boolean;
  presets?: AlarmSoundPreset[];
  selectedKey: AlarmSoundKey;
  onClose: () => void;
  onSave: (key: AlarmSoundKey) => void;
};

export function AlarmSoundSelector({
  visible,
  presets = ALARM_SOUND_PRESETS,
  selectedKey,
  onClose,
  onSave,
}: Props) {
  const [draft, setDraft] = useState<AlarmSoundKey>(selectedKey);
  const [previewKey, setPreviewKey] = useState<AlarmSoundKey | null>(null);
  const previewRef = useRef<AudioPlayer | null>(null);

  const stopPreview = useCallback(() => {
    const player = previewRef.current;
    previewRef.current = null;
    if (player) {
      // pause() actually halts the loop; remove() alone keeps audio playing on Android.
      try {
        player.pause();
      } catch {
        // ignore
      }
      try {
        player.remove();
      } catch {
        // ignore
      }
    }
    setPreviewKey(null);
  }, []);

  // Reset working selection + stop any preview each time the sheet opens.
  useEffect(() => {
    if (visible) setDraft(selectedKey);
    else stopPreview();
  }, [visible, selectedKey, stopPreview]);

  // Safety: always release the preview player on unmount.
  useEffect(() => stopPreview, [stopPreview]);

  const togglePreview = useCallback(
    (key: AlarmSoundKey) => {
      const wasPlayingThis = previewKey === key;
      // Always tear down whatever is playing first (prevents overlapping/stacked audio).
      stopPreview();
      if (wasPlayingThis) return;
      try {
        setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
        const player = createAudioPlayer(resolveAlarmSoundAsset(key));
        player.loop = true;
        player.play();
        previewRef.current = player;
        setPreviewKey(key);
      } catch (err) {
        console.warn('Preview failed', err);
        stopPreview();
      }
    },
    [previewKey, stopPreview],
  );

  const select = (key: AlarmSoundKey) => {
    setDraft(key);
    // Selecting a different sound stops the running preview.
    if (previewKey && previewKey !== key) stopPreview();
  };

  const handleClose = () => {
    stopPreview();
    onClose();
  };

  const handleSave = () => {
    stopPreview();
    onSave(draft);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <Text style={styles.title}>Pilih Suara Alarm</Text>
            <Text style={styles.subtitle}>Tersedia untuk semua pengguna.</Text>
          </View>

          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {presets.map((preset) => {
              const checked = draft === preset.key;
              const playing = previewKey === preset.key;
              return (
                <Pressable
                  key={preset.key}
                  onPress={() => select(preset.key)}
                  style={[styles.row, checked && styles.rowChecked]}>
                  <View style={styles.rowBody}>
                    <Text style={styles.rowName}>{preset.name}</Text>
                    <Text style={styles.rowDesc}>{preset.description}</Text>
                  </View>
                  <Pressable
                    onPress={() => togglePreview(preset.key)}
                    hitSlop={10}
                    style={styles.previewBtn}>
                    <Ionicons
                      name={playing ? 'stop' : 'play'}
                      size={18}
                      color={Colors.primarySoft}
                    />
                  </Pressable>
                  <Ionicons
                    name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={checked ? Colors.primary : Colors.border}
                  />
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.actions}>
            <AppButton title="Simpan Suara" onPress={handleSave} />
            <Pressable onPress={handleClose} hitSlop={8} style={styles.cancel}>
              <Text style={styles.cancelText}>Batal</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    maxHeight: '85%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  head: {
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  title: {
    color: Colors.primarySoft,
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textSubtle,
    fontSize: 13,
  },
  list: {
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  rowChecked: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceSoft,
  },
  rowBody: {
    flex: 1,
  },
  rowName: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  rowDesc: {
    color: Colors.textSubtle,
    fontSize: 12,
    marginTop: 2,
  },
  previewBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
  cancel: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  cancelText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
});
