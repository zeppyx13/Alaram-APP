import AsyncStorage from '@react-native-async-storage/async-storage';

// Local IoT preferences. Backend Alarm model does not (yet) bind a device per
// alarm, so the default physical-alarm device lives here until it moves to DB.
const IOT_ENABLED_KEY = 'snapwake:iot:enabled';
const IOT_DEFAULT_DEVICE_ID_KEY = 'snapwake:iot:defaultDeviceId';

export async function getIotEnabled(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(IOT_ENABLED_KEY);
  return raw === '1' || raw === 'true';
}

export async function setIotEnabled(value: boolean): Promise<void> {
  await AsyncStorage.setItem(IOT_ENABLED_KEY, value ? '1' : '0');
}

export async function getDefaultIotDeviceId(): Promise<string | null> {
  const raw = await AsyncStorage.getItem(IOT_DEFAULT_DEVICE_ID_KEY);
  return raw && raw.length > 0 ? raw : null;
}

export async function setDefaultIotDeviceId(
  id: string | number | null,
): Promise<void> {
  if (id == null) {
    await AsyncStorage.removeItem(IOT_DEFAULT_DEVICE_ID_KEY);
    return;
  }
  await AsyncStorage.setItem(IOT_DEFAULT_DEVICE_ID_KEY, String(id));
}
