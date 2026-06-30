import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AppDialogProvider } from '@/components/ui/AppDialog';
import { Colors } from '@/constants/theme';
import { AuthProvider } from '@/hooks/use-auth';
import { useNotifications } from '@/hooks/use-notifications';

// Boots notification permissions/channel and handles alarm taps app-wide.
function RuntimeSetup() {
  useNotifications();
  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppDialogProvider>
        <RuntimeSetup />
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="create-alarm" options={{ presentation: 'modal' }} />
          <Stack.Screen name="edit-alarm/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="upgrade-plan" options={{ presentation: 'modal' }} />
          <Stack.Screen name="scan" />
          <Stack.Screen name="iot-devices" />
          <Stack.Screen name="wake-result" options={{ gestureEnabled: false }} />
          <Stack.Screen name="leaderboard" />
        </Stack>
      </AppDialogProvider>
    </AuthProvider>
  );
}
