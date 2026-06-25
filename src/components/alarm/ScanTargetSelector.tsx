import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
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
import { resolveScanObjectIcon } from '@/constants/objects';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { ScanObject } from '@/types/api';

type Props = {
  visible: boolean;
  objects: ScanObject[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  selectedLabels: string[];
  onClose: () => void;
  onSave: (labels: string[]) => void;
};

export function ScanTargetSelector({
  visible,
  objects,
  loading,
  error,
  onRetry,
  selectedLabels,
  onClose,
  onSave,
}: Props) {
  const [draft, setDraft] = useState<string[]>(selectedLabels);

  // Reset the working selection each time the sheet opens.
  useEffect(() => {
    if (visible) setDraft(selectedLabels);
  }, [visible, selectedLabels]);

  const toggle = (cocoLabel: string) => {
    setDraft((prev) =>
      prev.includes(cocoLabel) ? prev.filter((l) => l !== cocoLabel) : [...prev, cocoLabel],
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <Text style={styles.title}>Pilih Target Scan</Text>
            <Text style={styles.subtitle}>
              {draft.length === 0 ? 'Random dari semua objek' : `${draft.length} objek dipilih`}
            </Text>
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color={Colors.primary} size="large" />
            </View>
          ) : error ? (
            <View style={styles.stateBox}>
              <Text style={styles.errorText}>{error}</Text>
              <AppButton title="Coba lagi" onPress={onRetry} fullWidth={false} />
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
              {objects.map((obj) => {
                const checked = draft.includes(obj.cocoLabel);
                return (
                  <Pressable
                    key={obj.cocoLabel}
                    onPress={() => toggle(obj.cocoLabel)}
                    style={[styles.row, checked && styles.rowChecked]}>
                    <Ionicons
                      name={resolveScanObjectIcon(obj)}
                      size={22}
                      color={checked ? Colors.primary : Colors.textMuted}
                    />
                    <View style={styles.rowBody}>
                      <Text style={styles.rowName}>{obj.nameId}</Text>
                      <Text style={styles.rowLabel}>{obj.cocoLabel}</Text>
                    </View>
                    <Ionicons
                      name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                      size={24}
                      color={checked ? Colors.primary : Colors.border}
                    />
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          <View style={styles.actions}>
            <AppButton title="Reset ke Random" variant="secondary" onPress={() => setDraft([])} />
            <AppButton title="Simpan Pilihan" onPress={() => onSave(draft)} />
            <Pressable onPress={onClose} hitSlop={8} style={styles.cancel}>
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
  stateBox: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
    gap: Spacing.lg,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 14,
    textAlign: 'center',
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
  rowLabel: {
    color: Colors.textSubtle,
    fontSize: 12,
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
