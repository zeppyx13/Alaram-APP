import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

export default function ProfileScreen() {
  const { user, authenticated, logout, refreshUser } = useAuth();
  const isPro = Boolean(user?.isPro);

  // Refresh user when the tab gains focus so plan changes show up without relaunch.
  useFocusEffect(
    useCallback(() => {
      if (authenticated) refreshUser().catch(() => {});
    }, [authenticated, refreshUser]),
  );

  const displayName = user?.name?.trim() || user?.email || 'Guest User';
  const initial = displayName.charAt(0).toUpperCase();

  const formatDate = (value?: string | null) => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(date);
  };

  const proUntil = isPro ? formatDate(user?.proExpiresAt) : null;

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
            {authenticated ? (user?.email ?? '') : 'Not signed in'}
          </Text>

          {authenticated ? (
            isPro ? (
              <>
                <View style={styles.proBadge}>
                  <Ionicons name="diamond" size={14} color={Colors.darkBrown} />
                  <Text style={styles.proBadgeText}>Pro Plan</Text>
                </View>
                {proUntil ? <Text style={styles.proUntil}>Aktif sampai {proUntil}</Text> : null}
              </>
            ) : (
              <Text style={styles.freePlan}>Free Plan</Text>
            )
          ) : null}
        </View>

        {authenticated && !isPro ? (
          <Pressable style={styles.upgradeCard} onPress={() => router.push('/upgrade-plan')}>
            <View style={styles.upgradeIcon}>
              <Ionicons name="diamond" size={22} color={Colors.primarySoft} />
            </View>
            <View style={styles.upgradeBody}>
              <Text style={styles.upgradeTitle}>Upgrade ke Pro</Text>
              <Text style={styles.upgradeSubtitle}>
                Buka fitur custom scan target dan pengalaman alarm yang lebih fleksibel.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textSubtle} />
          </Pressable>
        ) : null}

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
  freePlan: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '600',
    marginTop: Spacing.xs,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    marginTop: Spacing.xs,
  },
  proBadgeText: {
    color: Colors.darkBrown,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  proUntil: {
    color: Colors.textSubtle,
    fontSize: 12,
    marginTop: Spacing.xs,
  },
  upgradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.accent,
    padding: Spacing.lg,
  },
  upgradeIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeBody: {
    flex: 1,
    gap: Spacing.xs,
  },
  upgradeTitle: {
    color: Colors.primarySoft,
    fontSize: 16,
    fontWeight: '700',
  },
  upgradeSubtitle: {
    color: Colors.accent,
    fontSize: 13,
    lineHeight: 18,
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
