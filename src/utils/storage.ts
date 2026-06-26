import AsyncStorage from '@react-native-async-storage/async-storage';

import type { User } from '@/types/api';
import type { WakeResult } from '@/types/gamification';

const TOKEN_KEY = 'falaram.token';
const USER_KEY = 'falaram.user';
const WAKE_RESULT_KEY = 'falaram.latestWakeResult';

export async function saveToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function removeToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function saveUser(user: User): Promise<void> {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function getStoredUser(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export async function clearAuthStorage(): Promise<void> {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
}

// Latest wake result is handed from scan.tsx to the wake-result screen.
export async function saveLatestWakeResult(result: WakeResult): Promise<void> {
  await AsyncStorage.setItem(WAKE_RESULT_KEY, JSON.stringify(result));
}

export async function getLatestWakeResult(): Promise<WakeResult | null> {
  const raw = await AsyncStorage.getItem(WAKE_RESULT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as WakeResult;
  } catch {
    return null;
  }
}

export async function clearLatestWakeResult(): Promise<void> {
  await AsyncStorage.removeItem(WAKE_RESULT_KEY);
}
