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

import { AppInput } from '@/components/ui/AppInput';
import { useDialog } from '@/components/ui/AppDialog';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  requestForgotPasswordOtp,
  resendForgotPasswordOtp,
  resetPasswordWithOtp,
} from '@/services/api';
import { getApiErrorMessage } from '@/utils/api-error';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/(auth)/login');
}

export default function ForgotPasswordScreen() {
  const { alert } = useDialog();
  const [step, setStep] = useState<'request' | 'reset'>('request');

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  const handleRequest = async () => {
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setError('Masukkan email yang valid');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await requestForgotPasswordOtp(trimmed);
      setEmail(trimmed);
      setCooldown(RESEND_COOLDOWN);
      setStep('reset');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Gagal mengirim kode reset'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (otp.length !== OTP_LENGTH) {
      setError(`Masukkan kode ${OTP_LENGTH} digit`);
      return;
    }
    if (password.length < 6) {
      setError('Password minimal 6 karakter');
      return;
    }
    if (password !== confirm) {
      setError('Konfirmasi password tidak sama');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await resetPasswordWithOtp({ email: email.trim(), otp, newPassword: password });
      await alert({
        title: 'Password berhasil diubah',
        message: 'Silakan login dengan password baru.',
      });
      router.replace({ pathname: '/(auth)/login', params: { email: email.trim() } });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Gagal reset password'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0) return;
    setError(null);
    setResending(true);
    try {
      await resendForgotPasswordOtp(email.trim());
      setCooldown(RESEND_COOLDOWN);
      await alert({ title: 'Kode dikirim', message: `Cek email ${email.trim()}.` });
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
            <Text style={styles.title}>Reset password</Text>
            <Text style={styles.subtitle}>
              {step === 'request'
                ? 'Enter your email to receive a reset code'
                : 'Enter the code and your new password'}
            </Text>
          </View>

          <View style={styles.formCard}>
            {step === 'request' ? (
              <>
                <AppInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email"
                  keyboardType="email-address"
                />

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <Pressable
                  style={[styles.button, submitting && styles.buttonDisabled]}
                  onPress={handleRequest}
                  disabled={submitting}>
                  {submitting ? (
                    <ActivityIndicator color={Colors.darkBrown} />
                  ) : (
                    <Text style={styles.buttonText}>Send Reset Code</Text>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.email}>{email.trim()}</Text>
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
                <AppInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="New password"
                  secureTextEntry
                />
                <AppInput
                  value={confirm}
                  onChangeText={setConfirm}
                  placeholder="Confirm new password"
                  secureTextEntry
                />

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <Pressable
                  style={[styles.button, submitting && styles.buttonDisabled]}
                  onPress={handleReset}
                  disabled={submitting}>
                  {submitting ? (
                    <ActivityIndicator color={Colors.darkBrown} />
                  ) : (
                    <Text style={styles.buttonText}>Reset Password</Text>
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
              </>
            )}
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Remembered it? </Text>
            <Pressable onPress={() => router.replace('/(auth)/login')} hitSlop={8}>
              <Text style={styles.link}>Log in</Text>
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
    textAlign: 'center',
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  footerText: {
    color: Colors.textSubtle,
  },
  link: {
    color: Colors.primary,
    fontWeight: '600',
  },
});
