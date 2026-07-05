import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { useDialog } from '@/components/ui/AppDialog';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { createProCheckout, getMySubscription } from '@/services/api';
import type { SubscriptionStatus } from '@/types/api';
import { getApiErrorMessage } from '@/utils/api-error';

const FREE_FEATURES = [
  'Unlimited alarm',
  'Semua difficulty (sampai Impossible)',
  'Physical Alarm (IoT)',
  'Skip & Emergency Dismiss (Wake Tokens)',
  'Alarm history',
];

const PRO_FEATURES = [
  'Semua fitur Free',
  'Custom scan target pool',
  'Custom alarm sound',
  'Unlimited Skip Question',
  'Unlimited Emergency Dismiss',
];

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)/profile');
}

function formatDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export default function UpgradePlanScreen() {
  const { alert } = useDialog();
  const { user, refreshUser } = useAuth();

  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [, setLastOrderId] = useState<string | null>(null);

  const isPro = Boolean(user?.isPro || subscription?.isPro);

  const loadSubscription = useCallback(async () => {
    try {
      const status = await getMySubscription();
      setSubscription(status);
      await refreshUser();
    } catch (err) {
      // Status fetch is best-effort; don't block the screen.
      console.warn('Failed to load subscription', err);
    }
  }, [refreshUser]);

  // Refresh on focus.
  useFocusEffect(
    useCallback(() => {
      loadSubscription();
    }, [loadSubscription]),
  );

  // Refresh once when the app returns to foreground (e.g. back from Midtrans browser).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') loadSubscription();
    });
    return () => sub.remove();
  }, [loadSubscription]);

  const handleUpgrade = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const checkout = await createProCheckout();
      if (!checkout.redirectUrl) {
        await alert({ title: 'Checkout gagal', message: 'URL pembayaran tidak tersedia.' });
        return;
      }
      setLastOrderId(checkout.orderId);

      const canOpen = await Linking.canOpenURL(checkout.redirectUrl);
      if (!canOpen) {
        await alert({ title: 'Tidak bisa membuka pembayaran', message: checkout.redirectUrl });
        return;
      }
      await Linking.openURL(checkout.redirectUrl);
      await alert({
        title: 'Pembayaran dibuka',
        message:
          'Selesaikan pembayaran di halaman Midtrans. Setelah selesai, kembali ke aplikasi lalu tekan "Cek Status Pro".',
      });
    } catch (err) {
      await alert({ title: 'Upgrade gagal', message: getApiErrorMessage(err, 'Coba lagi nanti.') });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatus = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const status = await getMySubscription();
      setSubscription(status);
      await refreshUser();
      if (status.isPro) {
        await alert({ title: 'Berhasil', message: 'Akun kamu sekarang sudah Pro.' });
        goBack();
      } else {
        await alert({
          title: 'Belum aktif',
          message:
            'Pembayaran belum terkonfirmasi. Biasanya butuh beberapa detik setelah pembayaran berhasil.',
        });
      }
    } catch (err) {
      await alert({ title: 'Gagal cek status', message: getApiErrorMessage(err) });
    } finally {
      setChecking(false);
    }
  };

  const proUntil = formatDate(subscription?.proExpiresAt ?? user?.proExpiresAt);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable onPress={goBack} hitSlop={12} accessibilityLabel="Kembali">
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="diamond" size={28} color={Colors.primarySoft} />
          </View>
          <Text style={styles.title}>Upgrade to Pro</Text>
          <Text style={styles.subtitle}>Custom scan target untuk alarm yang lebih fleksibel.</Text>
        </View>

        {isPro ? (
          <View style={styles.proCard}>
            <View style={styles.proHeadRow}>
              <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
              <Text style={styles.proCardTitle}>Kamu sudah Pro</Text>
            </View>
            <Text style={styles.proCardDesc}>Semua fitur Pro sudah terbuka.</Text>
            {proUntil ? <Text style={styles.proCardDesc}>Aktif sampai {proUntil}</Text> : null}
          </View>
        ) : (
          <View style={styles.priceCard}>
            <View style={styles.recommendBadge}>
              <Text style={styles.recommendText}>RECOMMENDED</Text>
            </View>
            <Text style={styles.planName}>Pro Monthly</Text>
            <View style={styles.priceRow}>
              <Text style={styles.price}>Rp 15.000</Text>
              <Text style={styles.pricePeriod}> / bulan</Text>
            </View>
            <Text style={styles.priceHint}>Akses penuh semua fitur Pro.</Text>
          </View>
        )}

        <View style={styles.compareRow}>
          <FeatureColumn title="Free" tint={Colors.textMuted} features={FREE_FEATURES} />
          <FeatureColumn title="Pro" tint={Colors.primary} features={PRO_FEATURES} highlight />
        </View>

        <View style={styles.actions}>
          {isPro ? (
            <AppButton title="Kembali ke Profil" onPress={goBack} />
          ) : (
            <>
              <AppButton
                title={loading ? 'Membuka pembayaran...' : 'Upgrade Sekarang'}
                onPress={handleUpgrade}
                disabled={loading}
              />
              <AppButton
                title={checking ? 'Mengecek...' : 'Cek Status Pro'}
                variant="secondary"
                onPress={handleCheckStatus}
                disabled={checking}
              />
              <Pressable onPress={goBack} hitSlop={8} style={styles.laterButton}>
                <Text style={styles.laterText}>Nanti saja</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureColumn({
  title,
  tint,
  features,
  highlight,
}: {
  title: string;
  tint: string;
  features: string[];
  highlight?: boolean;
}) {
  return (
    <View style={[styles.column, highlight && styles.columnHighlight]}>
      <Text style={[styles.columnTitle, { color: tint }]}>{title}</Text>
      <View style={styles.featureList}>
        {features.map((f) => (
          <View key={f} style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color={tint} />
            <Text style={styles.featureText}>{f}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    color: Colors.primarySoft,
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textSubtle,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  priceCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.accent,
    padding: Spacing.xl,
    gap: Spacing.xs,
  },
  recommendBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    marginBottom: Spacing.sm,
  },
  recommendText: {
    color: Colors.darkBrown,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  planName: {
    color: Colors.primarySoft,
    fontSize: 18,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    color: Colors.text,
    fontSize: 34,
    fontWeight: '800',
  },
  pricePeriod: {
    color: Colors.textSubtle,
    fontSize: 15,
  },
  priceHint: {
    color: Colors.textSubtle,
    fontSize: 13,
  },
  proCard: {
    backgroundColor: Colors.surfaceSoft,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.primary,
    padding: Spacing.xl,
    gap: Spacing.xs,
  },
  proHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  proCardTitle: {
    color: Colors.primarySoft,
    fontSize: 18,
    fontWeight: '700',
  },
  proCardDesc: {
    color: Colors.textSubtle,
    fontSize: 13,
  },
  compareRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  column: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  columnHighlight: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceSoft,
  },
  columnTitle: {
    fontSize: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  featureList: {
    gap: Spacing.sm,
  },
  featureItem: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  featureText: {
    flex: 1,
    color: Colors.text,
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    gap: Spacing.md,
  },
  laterButton: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  laterText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
});
