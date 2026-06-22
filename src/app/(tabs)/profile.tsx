import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

export default function ProfileScreen() {
  const { user, authenticated, logout } = useAuth();

  const displayName = user?.name?.trim() || user?.email || 'Guest User';
  const initial = displayName.charAt(0).toUpperCase();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text style={styles.header}>Profile</Text>

      <View style={styles.content}>
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{authenticated ? initial : 'G'}</Text>
          </View>
          <Text style={styles.name}>{authenticated ? displayName : 'Guest User'}</Text>
          <Text style={styles.meta}>
            {authenticated ? (user?.email ?? 'Free plan') : 'Not signed in'}
          </Text>
          {authenticated ? <Text style={styles.plan}>Free plan</Text> : null}
        </View>

        {authenticated ? (
          <Pressable style={styles.button} onPress={handleLogout}>
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.button} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.buttonText}>Login / Register</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '700',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    gap: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  avatarText: {
    color: Colors.primary,
    fontSize: 28,
    fontWeight: '700',
  },
  name: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '600',
  },
  meta: {
    color: Colors.textSubtle,
    fontSize: 14,
  },
  plan: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  buttonText: {
    color: Colors.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  logoutText: {
    color: Colors.danger,
    fontSize: 15,
    fontWeight: '600',
  },
});
