import { Ionicons } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { useDialog } from '@/components/ui/AppDialog';
import { AppInput } from '@/components/ui/AppInput';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useIotDevices } from '@/hooks/use-iot-devices';
import type { IotDevice } from '@/types/iot';
import { getApiErrorMessage } from '@/utils/api-error';
import {
  getDefaultIotDeviceId,
  getIotEnabled,
  setDefaultIotDeviceId,
  setIotEnabled,
} from '@/utils/iot-device-storage';

// Map IoT failures to the user-facing copy from the spec (Part J).
function iotErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 503) return 'Physical alarm service is currently disabled on the server.';
    if (status === 404) return 'Device not found or you do not have access.';
    if (status === 502 || status === 504) {
      return 'Failed to reach physical alarm device. Check WiFi/MQTT connection.';
    }
  }
  return getApiErrorMessage(err, 'Failed to reach physical alarm device.');
}

function formatLastSeen(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function IotDevicesScreen() {
  const { alert, confirm } = useDialog();
  const {
    devices,
    isLoading,
    isRefreshing,
    error,
    refresh,
    createDevice,
    updateDevice,
    deleteDevice,
    pingDevice,
    testRingDevice,
    stopDevice,
  } = useIotDevices();

  const [enabled, setEnabled] = useState(false);
  const [defaultDeviceId, setDefaultId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [deviceKey, setDeviceKey] = useState('');
  const [nameError, setNameError] = useState<string | undefined>();
  const [deviceKeyError, setDeviceKeyError] = useState<string | undefined>();
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Tracks which device id has a command in flight, for per-card spinners.
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    getIotEnabled().then(setEnabled).catch(() => {});
    getDefaultIotDeviceId().then(setDefaultId).catch(() => {});
  }, []);

  const toggleEnabled = useCallback(async (value: boolean) => {
    setEnabled(value);
    await setIotEnabled(value).catch(() => {});
  }, []);

  const handleSetDefault = useCallback(async (id: string | number) => {
    const next = String(id);
    setDefaultId(next);
    await setDefaultIotDeviceId(next).catch(() => {});
  }, []);

  const resetForm = useCallback(() => {
    setName('');
    setDeviceKey('');
    setNameError(undefined);
    setDeviceKeyError(undefined);
    setEditingId(null);
  }, []);

  const startEdit = useCallback((device: IotDevice) => {
    setEditingId(device.id);
    setName(device.name);
    setDeviceKey('');
    setNameError(undefined);
    setDeviceKeyError(undefined);
  }, []);

  const handleSubmit = useCallback(async () => {
    const trimmedName = name.trim();
    const trimmedKey = deviceKey.trim();
    const isEditing = editingId != null;

    let invalid = false;
    if (!trimmedName) {
      setNameError('Device name wajib diisi.');
      invalid = true;
    }
    // Device key is required when adding a new device (edit only renames).
    if (!isEditing && !trimmedKey) {
      setDeviceKeyError('Device key is required');
      invalid = true;
    }
    if (invalid) return;

    setSubmitting(true);
    try {
      if (isEditing) {
        await updateDevice(editingId, { name: trimmedName });
      } else {
        await createDevice({
          name: trimmedName,
          deviceKey: trimmedKey,
          isActive: true,
        });
      }
      resetForm();
    } catch (err) {
      alert({ title: 'Gagal', message: iotErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  }, [name, deviceKey, editingId, updateDevice, createDevice, resetForm, alert]);

  const runCommand = useCallback(
    async (id: string | number, action: () => Promise<unknown>, successMsg: string) => {
      setBusyId(String(id));
      try {
        await action();
        alert({ title: 'OK', message: successMsg });
      } catch (err) {
        alert({ title: 'Gagal', message: iotErrorMessage(err) });
      } finally {
        setBusyId(null);
      }
    },
    [alert],
  );

  const handleDelete = useCallback(
    async (device: IotDevice) => {
      const ok = await confirm({
        title: 'Hapus device?',
        message: `Device "${device.name}" akan dihapus.`,
        confirmText: 'Hapus',
        destructive: true,
      });
      if (!ok) return;
      try {
        await deleteDevice(device.id);
        if (defaultDeviceId === String(device.id)) {
          setDefaultId(null);
          await setDefaultIotDeviceId(null).catch(() => {});
        }
        if (editingId === device.id) resetForm();
      } catch (err) {
        alert({ title: 'Gagal', message: iotErrorMessage(err) });
      }
    },
    [confirm, deleteDevice, defaultDeviceId, editingId, resetForm, alert],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Physical Alarm Devices"
        subtitle="Connect SnapWake to your ESP32 alarm device."
        right={
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
        }
      />

      <KeyboardAvoidingView
        style={styles.flex}
        // Android ships edge-to-edge in SDK 56, which disables native adjustResize,
        // so KAV must actively pad on Android too (not just iOS).
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={Colors.primary} />
          }>
        <View style={styles.toggleRow}>
          <View style={styles.toggleBody}>
            <Text style={styles.toggleTitle}>Ring physical device with alarm</Text>
            <Text style={styles.toggleDesc}>
              When on, the default device below rings together with your phone alarm.
            </Text>
          </View>
          <Switch
            value={enabled}
            onValueChange={toggleEnabled}
            trackColor={{ false: Colors.surfaceSoft, true: Colors.accent }}
            thumbColor={enabled ? Colors.primarySoft : Colors.textSubtle}
            ios_backgroundColor={Colors.surfaceSoft}
          />
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : error ? (
          <EmptyState
            icon={<Ionicons name="cloud-offline-outline" size={36} color={Colors.danger} />}
            title="Gagal memuat device"
            description={error}
            actionTitle="Coba lagi"
            onActionPress={refresh}
          />
        ) : devices.length === 0 ? (
          <EmptyState
            icon={<Ionicons name="hardware-chip-outline" size={36} color={Colors.accent} />}
            title="No physical alarm device yet."
            description="Add your ESP32 device to let SnapWake trigger a real alarm."
          />
        ) : (
          <View style={styles.list}>
            {devices.map((device) => {
              const isDefault = defaultDeviceId === String(device.id);
              const lastSeen = formatLastSeen(device.lastSeenAt);
              const busy = busyId === String(device.id);
              return (
                <View key={String(device.id)} style={styles.card}>
                  <View style={styles.cardHead}>
                    <View style={styles.cardHeadBody}>
                      <Text style={styles.deviceName}>{device.name}</Text>
                      <View style={styles.statusRow}>
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: device.isActive ? Colors.success : Colors.textSubtle },
                          ]}
                        />
                        <Text style={styles.statusText}>
                          {device.isActive ? 'Active' : 'Inactive'}
                        </Text>
                        {isDefault ? (
                          <View style={styles.defaultBadge}>
                            <Text style={styles.defaultBadgeText}>DEFAULT</Text>
                          </View>
                        ) : null}
                      </View>
                      {lastSeen ? (
                        <Text style={styles.metaText}>Last seen {lastSeen}</Text>
                      ) : null}
                      {device.mqttTopic ? (
                        <Text style={styles.mqttText} numberOfLines={1}>
                          {device.mqttTopic}
                        </Text>
                      ) : null}
                    </View>
                    {busy ? <ActivityIndicator color={Colors.primary} /> : null}
                  </View>

                  <View style={styles.actionRow}>
                    <CommandChip
                      icon="pulse-outline"
                      label="Ping"
                      disabled={busy}
                      onPress={() => runCommand(device.id, () => pingDevice(device.id), 'Ping sent.')}
                    />
                    <CommandChip
                      icon="notifications-outline"
                      label="Test Ring"
                      disabled={busy}
                      onPress={() =>
                        runCommand(device.id, () => testRingDevice(device.id), 'Test ring sent.')
                      }
                    />
                    <CommandChip
                      icon="stop-circle-outline"
                      label="Stop"
                      disabled={busy}
                      onPress={() => runCommand(device.id, () => stopDevice(device.id), 'Stop sent.')}
                    />
                  </View>

                  <View style={styles.footerRow}>
                    <Pressable
                      onPress={() => handleSetDefault(device.id)}
                      disabled={isDefault}
                      hitSlop={8}>
                      <Text style={[styles.footerLink, isDefault && styles.footerLinkMuted]}>
                        {isDefault ? 'Default device' : 'Set as default'}
                      </Text>
                    </Pressable>
                    <View style={styles.footerRight}>
                      <Pressable onPress={() => startEdit(device)} hitSlop={8}>
                        <Text style={styles.footerLink}>Edit</Text>
                      </Pressable>
                      <Pressable onPress={() => handleDelete(device)} hitSlop={8}>
                        <Text style={styles.footerDanger}>Delete</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{editingId != null ? 'Edit Device' : 'Add Device'}</Text>
          <AppInput
            label="Device name"
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (nameError) setNameError(undefined);
            }}
            placeholder="Bedroom Clock"
            error={nameError}
          />
          {editingId == null ? (
            <AppInput
              label="Device Key"
              value={deviceKey}
              onChangeText={(t) => {
                setDeviceKey(t);
                if (deviceKeyError) setDeviceKeyError(undefined);
              }}
              placeholder="Key behind the product"
              error={deviceKeyError}
            />
          ) : null}
          <View style={styles.formActions}>
            <AppButton
              title={submitting ? 'Menyimpan...' : editingId != null ? 'Save Changes' : 'Add Device'}
              onPress={handleSubmit}
              disabled={submitting}
            />
            {editingId != null ? (
              <AppButton title="Cancel" variant="ghost" onPress={resetForm} />
            ) : null}
          </View>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function CommandChip({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.chip, pressed && styles.chipPressed, disabled && styles.chipDisabled]}>
      <Ionicons name={icon} size={16} color={Colors.primarySoft} />
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  back: {
    color: Colors.primary,
    fontSize: 16,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    // Large bottom pad so the Add Device form + submit button clear the Android
    // keyboard and stay scrollable into view while typing.
    paddingBottom: 180,
    gap: Spacing.xl,
  },
  center: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  toggleBody: {
    flex: 1,
    gap: Spacing.xs,
  },
  toggleTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  toggleDesc: {
    color: Colors.textSubtle,
    fontSize: 13,
    lineHeight: 18,
  },
  list: {
    gap: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  cardHeadBody: {
    flex: 1,
    gap: Spacing.xs,
  },
  deviceName: {
    color: Colors.primarySoft,
    fontSize: 18,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  defaultBadge: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
  },
  defaultBadgeText: {
    color: Colors.darkBrown,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metaText: {
    color: Colors.textSubtle,
    fontSize: 12,
  },
  mqttText: {
    color: 'rgba(244, 224, 192, 0.4)',
    fontSize: 11,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceSoft,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
  },
  chipPressed: {
    opacity: 0.7,
  },
  chipDisabled: {
    opacity: 0.4,
  },
  chipText: {
    color: Colors.primarySoft,
    fontSize: 13,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
  },
  footerRight: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  footerLink: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  footerLinkMuted: {
    color: Colors.textSubtle,
  },
  footerDanger: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  formTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  formActions: {
    gap: Spacing.sm,
  },
});
