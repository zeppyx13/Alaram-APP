// IoT Physical Alarm (ESP32) types. Tolerant of extra/unknown backend fields and
// of numeric vs string (cuid) ids.

export type IotDevice = {
  id: number | string;
  userId?: number | string;
  name: string;
  deviceKey?: string;
  mqttTopic?: string;
  isActive: boolean;
  lastSeenAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type IotDeviceEvent = {
  id: number | string;
  userId?: number | string;
  deviceId?: number | string | null;
  alarmId?: number | string | null;
  type: string;
  payload?: unknown;
  createdAt?: string;
};

export type CreateIotDevicePayload = {
  name: string;
  deviceKey: string;
  isActive?: boolean;
};

export type UpdateIotDevicePayload = {
  name?: string;
  isActive?: boolean;
};

export type IotAlarmRingingPayload = {
  alarmId: number | string;
  deviceId?: number | string;
};

export type IotAlarmDismissedPayload = {
  alarmId: number | string;
  deviceId?: number | string;
};
