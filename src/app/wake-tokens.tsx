import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { useDialog } from '@/components/ui/AppDialog';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useWakeTokens } from '@/hooks/use-wake-tokens';
import type { WakeTokenPackage } from '@/types/wake-token';
import { getApiErrorMessage } from '@/utils/api-error';

const WAKE_TOKEN_INFO =
  'Wake Tokens dipakai untuk fitur bantuan cepat seperti Skip Question dan Emergency Dismiss. Upgrade ke Pro untuk memakainya tanpa batas.';

function formatIdr(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`;
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)/profile');
}

export default function WakeTokensScreen() {
  const { alert } = useDialog();
  const { user } = useAuth();
  const isPro = Boolean(user?.isPro);
  const {
    balance,
    packages,
    loadingWallet,
    loadingPackages,
    refreshWallet,
    loadPackages,
    checkoutPackage,
  } = useWakeTokens();

  const [buyingKey, setBuyingKey] = useState<string | null>(null);

  const refresh = useCallback(() => {
    refreshWallet().catch(() => {});
    loadPackages().catch(() => {});
  }, [refreshWallet, loadPackages]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  // Refresh balance when returning from the Midtrans browser.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshWallet().catch(() => {});
    });
    return () => sub.remove();
  }, [refreshWallet]);

  const handleBuy = async (pkg: WakeTokenPackage) => {
    if (buyingKey) return;
    setBuyingKey(pkg.key);
    try {
      const checkout = await checkoutPackage(pkg.key);
      if (!checkout.redirectUrl) {
        await alert({ title: 'Checkout gagal', message: 'URL pembayaran tidak tersedia.' });
        return;
      }
      const canOpen = await Linking.canOpenURL(checkout.redirectUrl);
      if (!canOpen) {
        await alert({ title: 'Tidak bisa membuka pembayaran', message: checkout.redirectUrl });
        return;
      }
      await Linking.openURL(checkout.redirectUrl);
      await alert({
        title: 'Pembayaran dibuka',
        message:
          'Selesaikan pembayaran di halaman Midtrans. Setelah selesai, kembali ke aplikasi lalu tekan "Refresh Balance".',
      });
    } catch (err) {
      await alert({
        title: 'Gagal',
        message: getApiErrorMessage(err, 'Unable to create checkout. Please try again.'),
      });
    } finally {
      setBuyingKey(null);
    }
  };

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
            <Ionicons name="flash" size={26} color={Colors.primarySoft} />
          </View>
          <Text style={styles.title}>Wake Token Wallet</Text>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Balance</Text>
          <View style={styles.balanceRow}>
            <Ionicons name="flash" size={26} color={Colors.primary} />
            <Text style={styles.balanceValue}>{loadingWallet ? '…' : balance}</Text>
            <Text style={styles.balanceUnit}>Wake Tokens</Text>
          </View>
          {isPro ? (
            <Text style={styles.proNote}>
              Unlimited skips & emergency dismiss included with Pro.
            </Text>
          ) : null}
        </View>

        <Text style={styles.infoText}>{WAKE_TOKEN_INFO}</Text>

        <Text style={styles.sectionTitle}>Packages</Text>
        {loadingPackages && packages.length === 0 ? (
          <ActivityIndicator color={Colors.primary} style={{ marginVertical: Spacing.lg }} />
        ) : packages.length === 0 ? (
          <Text style={styles.infoText}>Paket belum tersedia. Coba refresh.</Text>
        ) : (
          <View style={styles.packageList}>
            {packages.map((pkg) => (
              <Pressable
                key={pkg.key}
                style={styles.packageCard}
                disabled={buyingKey != null}
                onPress={() => handleBuy(pkg)}
                android_ripple={{ color: Colors.surfaceSoft }}>
                <View style={styles.packageIcon}>
                  <Ionicons name="flash" size={22} color={Colors.primarySoft} />
                </View>
                <View style={styles.packageBody}>
                  <Text style={styles.packageTokens}>{pkg.tokens} Wake Tokens</Text>
                  {pkg.label ? <Text style={styles.packageDesc}>{pkg.label}</Text> : null}
                </View>
                <Text style={styles.packagePrice}>
                  {buyingKey === pkg.key ? '…' : formatIdr(pkg.price)}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.actions}>
          <AppButton
            title={loadingWallet ? 'Refreshing...' : 'Refresh Balance'}
            variant="secondary"
            onPress={() => refreshWallet().catch(() => {})}
            disabled={loadingWallet}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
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
    fontSize: 24,
    fontWeight: '700',
  },
  balanceCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.accent,
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  balanceLabel: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
  },
  balanceValue: {
    color: Colors.text,
    fontSize: 40,
    fontWeight: '800',
  },
  balanceUnit: {
    color: Colors.textSubtle,
    fontSize: 14,
  },
  proNote: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  infoText: {
    color: Colors.textSubtle,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  packageList: {
    gap: Spacing.md,
  },
  packageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  packageIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packageBody: {
    flex: 1,
    gap: 2,
  },
  packageTokens: {
    color: Colors.primarySoft,
    fontSize: 16,
    fontWeight: '700',
  },
  packageDesc: {
    color: Colors.textSubtle,
    fontSize: 12,
  },
  packagePrice: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  actions: {
    gap: Spacing.md,
  },
});
