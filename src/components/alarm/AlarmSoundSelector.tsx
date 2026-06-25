import { Ionicons } from '@expo/vector-icons';
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { useDialog } from '@/components/ui/AppDialog';
import { ALARM_SOUND_PRESETS, resolveAlarmSoundAsset } from '@/constants/alarm-sounds';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  deleteCustomAlarmSound,
  getCustomAlarmSounds,
  uploadCustomAlarmSound,
} from '@/services/api';
import type { AlarmSoundKey, AlarmSoundPreset, CustomAlarmSound } from '@/types/api';
import { getApiErrorMessage } from '@/utils/api-error';
import {
  INVALID_SOUND_MESSAGE,
  mimeFromExtension,
  validateCustomSoundFile,
} from '@/utils/audio-file-validation';
import { toAbsoluteAudioUrl } from '@/utils/audio-url';

type SaveResult = { soundKey: AlarmSoundKey; customSoundId: string | null };

type Props = {
  visible: boolean;
  presets?: AlarmSoundPreset[];
  selectedKey: AlarmSoundKey;
  selectedCustomSoundId?: string | null;
  isPro: boolean;
  onClose: () => void;
  onSave: (result: SaveResult) => void;
};

export function AlarmSoundSelector({
  visible,
  presets = ALARM_SOUND_PRESETS,
  selectedKey,
  selectedCustomSoundId = null,
  isPro,
  onClose,
  onSave,
}: Props) {
  const { alert, confirm } = useDialog();

  const [draftKey, setDraftKey] = useState<AlarmSoundKey>(selectedKey);
  const [draftCustomId, setDraftCustomId] = useState<string | null>(selectedCustomSoundId);

  const [customSounds, setCustomSounds] = useState<CustomAlarmSound[]>([]);
  const [loadingCustom, setLoadingCustom] = useState(false);
  const [uploading, setUploading] = useState(false);

  // previewToken identifies which row is playing: `preset:<key>` or `custom:<id>`.
  const [previewToken, setPreviewToken] = useState<string | null>(null);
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
    setPreviewToken(null);
  }, []);

  const loadCustomSounds = useCallback(async () => {
    if (!isPro) return;
    setLoadingCustom(true);
    try {
      setCustomSounds(await getCustomAlarmSounds());
    } catch (err) {
      console.warn('getCustomAlarmSounds failed', err);
    } finally {
      setLoadingCustom(false);
    }
  }, [isPro]);

  // Reset working selection + (re)load custom list each time the sheet opens.
  useEffect(() => {
    if (visible) {
      setDraftKey(selectedKey);
      setDraftCustomId(selectedCustomSoundId);
      loadCustomSounds();
    } else {
      stopPreview();
    }
  }, [visible, selectedKey, selectedCustomSoundId, loadCustomSounds, stopPreview]);

  // Safety: always release the preview player on unmount.
  useEffect(() => stopPreview, [stopPreview]);

  const startPreview = useCallback(
    (token: string, source: number | { uri: string }) => {
      const wasPlayingThis = previewToken === token;
      stopPreview();
      if (wasPlayingThis) return;
      try {
        setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
        const player = createAudioPlayer(source as any);
        player.loop = true;
        player.play();
        previewRef.current = player;
        setPreviewToken(token);
      } catch (err) {
        console.warn('Preview failed', err);
        stopPreview();
        alert({ title: 'Gagal', message: 'Gagal memutar preview sound.' });
      }
    },
    [previewToken, stopPreview, alert],
  );

  const selectPreset = (key: AlarmSoundKey) => {
    setDraftKey(key);
    setDraftCustomId(null);
  };

  const selectCustom = (id: string) => {
    setDraftCustomId(id);
    // draftKey stays as the fallback preset.
  };

  const handleUpload = async () => {
    if (!isPro || uploading) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/mpeg', 'audio/wav', 'audio/x-wav'],
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset) return;

      const check = validateCustomSoundFile({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        size: asset.size,
      });
      if (!check.valid) {
        alert({ title: 'File tidak didukung', message: check.message ?? INVALID_SOUND_MESSAGE });
        return;
      }

      setUploading(true);
      stopPreview();
      const uploaded = await uploadCustomAlarmSound({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType ?? mimeFromExtension(asset.name),
      });
      await loadCustomSounds();
      // Auto-select the freshly uploaded sound.
      setDraftCustomId(uploaded.id);
    } catch (err) {
      alert({ title: 'Upload gagal', message: getApiErrorMessage(err, 'Gagal mengunggah sound.') });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (sound: CustomAlarmSound) => {
    const ok = await confirm({
      title: 'Hapus sound',
      message: `Hapus "${sound.name}"? Alarm yang memakainya akan kembali ke preset.`,
      confirmText: 'Hapus',
      destructive: true,
    });
    if (!ok) return;
    stopPreview();
    try {
      await deleteCustomAlarmSound(sound.id);
      if (draftCustomId === sound.id) setDraftCustomId(null);
      await loadCustomSounds();
    } catch (err) {
      alert({ title: 'Gagal', message: getApiErrorMessage(err, 'Gagal menghapus sound.') });
    }
  };

  const handleClose = () => {
    stopPreview();
    onClose();
  };

  const handleSave = () => {
    stopPreview();
    onSave({ soundKey: draftKey, customSoundId: isPro ? draftCustomId : null });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <Text style={styles.title}>Pilih Suara Alarm</Text>
            <Text style={styles.subtitle}>Preset untuk semua, custom untuk akun Pro.</Text>
          </View>

          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            <Text style={styles.groupLabel}>Preset Sounds</Text>
            {presets.map((preset) => {
              const checked = draftCustomId == null && draftKey === preset.key;
              const token = `preset:${preset.key}`;
              const playing = previewToken === token;
              return (
                <Pressable
                  key={preset.key}
                  onPress={() => selectPreset(preset.key)}
                  style={[styles.row, checked && styles.rowChecked]}>
                  <View style={styles.rowBody}>
                    <Text style={styles.rowName}>{preset.name}</Text>
                    <Text style={styles.rowDesc}>{preset.description}</Text>
                  </View>
                  <Pressable
                    onPress={() => startPreview(token, resolveAlarmSoundAsset(preset.key))}
                    hitSlop={10}
                    style={styles.previewBtn}>
                    <Ionicons name={playing ? 'stop' : 'play'} size={18} color={Colors.primarySoft} />
                  </Pressable>
                  <Ionicons
                    name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={checked ? Colors.primary : Colors.border}
                  />
                </Pressable>
              );
            })}

            <View style={styles.groupHeadRow}>
              <Text style={styles.groupLabel}>Custom Sounds</Text>
              <View style={styles.proTag}>
                <Text style={styles.proTagText}>PRO</Text>
              </View>
            </View>

            {!isPro ? (
              <View style={styles.lockCard}>
                <Ionicons name="lock-closed" size={22} color={Colors.accent} />
                <Text style={styles.lockText}>
                  Upload nada alarm sendiri hanya tersedia untuk akun Pro.
                </Text>
                <AppButton
                  title="Upgrade ke Pro"
                  onPress={() => {
                    handleClose();
                    router.push('/upgrade-plan');
                  }}
                />
              </View>
            ) : (
              <>
                <Pressable
                  onPress={handleUpload}
                  disabled={uploading}
                  style={[styles.uploadBtn, uploading && styles.uploadBtnDisabled]}>
                  {uploading ? (
                    <ActivityIndicator color={Colors.primarySoft} size="small" />
                  ) : (
                    <Ionicons name="cloud-upload-outline" size={20} color={Colors.primarySoft} />
                  )}
                  <Text style={styles.uploadText}>
                    {uploading ? 'Mengunggah...' : 'Upload Sound (.mp3 / .wav)'}
                  </Text>
                </Pressable>

                {loadingCustom ? (
                  <ActivityIndicator color={Colors.primary} style={styles.customLoader} />
                ) : customSounds.length === 0 ? (
                  <Text style={styles.emptyCustom}>Belum ada custom sound.</Text>
                ) : (
                  customSounds.map((sound) => {
                    const checked = draftCustomId === sound.id;
                    const token = `custom:${sound.id}`;
                    const playing = previewToken === token;
                    return (
                      <Pressable
                        key={sound.id}
                        onPress={() => selectCustom(sound.id)}
                        style={[styles.row, checked && styles.rowChecked]}>
                        <View style={styles.rowBody}>
                          <Text style={styles.rowName} numberOfLines={1}>
                            {sound.name}
                          </Text>
                          <Text style={styles.rowDesc} numberOfLines={1}>
                            {sound.originalName ?? 'Custom sound'}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => {
                            const url = toAbsoluteAudioUrl(sound.fileUrl);
                            if (!url) {
                              alert({ title: 'Gagal', message: 'Gagal memutar preview sound.' });
                              return;
                            }
                            startPreview(token, { uri: url });
                          }}
                          hitSlop={10}
                          style={styles.previewBtn}>
                          <Ionicons
                            name={playing ? 'stop' : 'play'}
                            size={18}
                            color={Colors.primarySoft}
                          />
                        </Pressable>
                        <Pressable
                          onPress={() => handleDelete(sound)}
                          hitSlop={10}
                          style={styles.deleteBtn}>
                          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                        </Pressable>
                        <Ionicons
                          name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                          size={24}
                          color={checked ? Colors.primary : Colors.border}
                        />
                      </Pressable>
                    );
                  })
                )}
              </>
            )}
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
  groupLabel: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: Spacing.sm,
  },
  groupHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  proTag: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
  },
  proTagText: {
    color: Colors.darkBrown,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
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
  deleteBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceSoft,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.accent,
    borderStyle: 'dashed',
    paddingVertical: Spacing.lg,
  },
  uploadBtnDisabled: {
    opacity: 0.6,
  },
  uploadText: {
    color: Colors.primarySoft,
    fontSize: 14,
    fontWeight: '600',
  },
  customLoader: {
    marginVertical: Spacing.md,
  },
  emptyCustom: {
    color: Colors.textSubtle,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: Spacing.md,
  },
  lockCard: {
    gap: Spacing.md,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
  },
  lockText: {
    color: Colors.textSubtle,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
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
