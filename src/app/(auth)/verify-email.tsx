import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDialog } from '@/components/ui/AppDialog';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { confirmVerifyEmailOtp, resendVerifyEmailOtp } from '@/services/api';
import { getApiErrorMessage } from '@/utils/api-error';
import { getToken } from '@/utils/storage';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/(auth)/login');
}

export default function VerifyEmailScreen() {
  const { alert } = useDialog();
  const { user, refreshUser } = useAuth();
  // Informational only — the protected endpoint takes the email from the JWT.
  const email = (user?.email ?? '').trim();

  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Verify routes are protected — without a token there is no session to
  // verify. Bounce back to login.
  useEffect(() => {
    let active = true;
    (async () => {
      const token = await getToken();
      if (active && !token) {
        await alert({
          title: 'Sesi tidak ditemukan',
          message: 'Silakan login terlebih dahulu.',
        });
        router.replace('/(auth)/login');
      }
    })();
    return () => {
      active = false;
    };
  }, [alert]);

  // Countdown for the resend cooldown.
  useEffect(() => {
    if (cooldown <= 0) return;
    timerRef.current = setInterval(() => {
      setCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [cooldown]);

  const handleOtpChange = (text: string) => {
    setOtp(text.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH));
  };

  const handleVerify = async () => {
    if (otp.length !== OTP_LENGTH) {
      setError(`Masukkan kode ${OTP_LENGTH} digit`);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await confirmVerifyEmailOtp({ otp });
      // Pull the updated user (emailVerifiedAt set) into auth state.
      try {
        await refreshUser();
      } catch {
        // no-op: verification succeeded; refresh is best-effort
      }
      await alert({
        title: 'Email terverifikasi',
        message: 'Akun kamu sudah aktif.',
      });
      router.replace('/(tabs)/home');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Kode OTP salah atau kedaluwarsa'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0) return;
    setError(null);
    setResending(true);
    try {
      await resendVerifyEmailOtp();
      setCooldown(RESEND_COOLDOWN);
      await alert({
        title: 'Kode dikirim',
        message: email ? `Cek email ${email}.` : 'Cek email kamu.',
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Gagal mengirim ulang kode'));
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Pressable style={styles.back} onPress={goBack} hitSlop={12} accessibilityLabel="Kembali">
        <Ionicons name="arrow-back" size={24} color={Colors.primary} />
      </Pressable>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.title}>Verify your email</Text>
            <Text style={styles.subtitle}>We sent a 6-digit code to your email</Text>
            {email ? <Text style={styles.email}>{email}</Text> : null}
          </View>

          <View style={styles.formCard}>
            <TextInput
              style={styles.otpInput}
              value={otp}
              onChangeText={handleOtpChange}
              placeholder="••••••"
              placeholderTextColor={Colors.textSubtle}
              keyboardType="numeric"
              maxLength={OTP_LENGTH}
              autoCapitalize="none"
              selectionColor={Colors.primary}
              textAlign="center"
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              style={[styles.button, submitting && styles.buttonDisabled]}
              onPress={handleVerify}
              disabled={submitting}>
              {submitting ? (
                <ActivityIndicator color={Colors.darkBrown} />
              ) : (
                <Text style={styles.buttonText}>Verify Email</Text>
              )}
            </Pressable>

            <Pressable
              style={styles.resend}
              onPress={handleResend}
              disabled={resending || cooldown > 0}
              hitSlop={8}>
              {resending ? (
                <ActivityIndicator color={Colors.primary} />
              ) : (
                <Text style={[styles.resendText, cooldown > 0 && styles.resendDisabled]}>
                  {cooldown > 0 ? `Resend Code (${cooldown}s)` : 'Resend Code'}
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  back: {
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.lg,
    zIndex: 10,
    padding: Spacing.sm,
  },
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
    justifyContent: 'center',
    gap: Spacing.xxl,
  },
  header: {
    gap: Spacing.sm,
    alignItems: 'center',
  },
  title: {
    color: Colors.primary,
    fontSize: 32,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: Colors.textSubtle,
    fontSize: 16,
    textAlign: 'center',
  },
  email: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  otpInput: {
    backgroundColor: Colors.surfaceSoft,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.lg,
    color: Colors.text,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 8,
  },
  error: {
    color: Colors.danger,
    fontSize: 13,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: Colors.darkBrown,
    fontSize: 16,
    fontWeight: '700',
  },
  resend: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  resendText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  resendDisabled: {
    color: Colors.textSubtle,
  },
});
