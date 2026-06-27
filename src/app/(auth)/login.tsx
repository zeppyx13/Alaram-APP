import { Image } from 'expo-image';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppInput } from '@/components/ui/AppInput';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { requestVerifyEmailOtp } from '@/services/api';
import { getApiErrorMessage, isEmailNotVerifiedError } from '@/utils/api-error';

export default function LoginScreen() {
  const { login } = useAuth();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState((params.email ?? '').trim());
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      // Backend returned a token for an unverified user: token is now stored,
      // so the protected verify endpoint can be called. Send a fresh OTP and
      // route to the verification screen.
      if (user.isEmailVerified === false) {
        try {
          await requestVerifyEmailOtp();
        } catch {
          // no-op: resend is available on the verify screen
        }
        router.replace('/(auth)/verify-email');
        return;
      }
      router.replace('/(tabs)/home');
    } catch (err) {
      // Login rejected without a token (EMAIL_NOT_VERIFIED). Can't call the
      // protected verify endpoint, so just surface the message.
      if (isEmailNotVerifiedError(err)) {
        setError('Email belum diverifikasi. Silakan verifikasi OTP terlebih dahulu.');
      } else {
        setError(getApiErrorMessage(err, 'Email atau password salah'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Image
              source={require('../../../assets/logo/SnapWake.png')}
              style={styles.logo}
              contentFit="contain"
            />
          </View>

          <View style={styles.formCard}>
            <AppInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              keyboardType="email-address"
            />
            <AppInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              style={[styles.button, submitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={submitting}>
              {submitting ? (
                <ActivityIndicator color={Colors.darkBrown} />
              ) : (
                <Text style={styles.buttonText}>Log In</Text>
              )}
            </Pressable>

            <Pressable
              style={styles.forgot}
              onPress={() => router.push('/(auth)/forgot-password')}
              hitSlop={8}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>No account yet? </Text>
            <Link href="/(auth)/register" style={styles.link}>
              Create one
            </Link>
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
    gap: Spacing.lg,
  },
  header: {
    gap: Spacing.sm,
    alignItems: 'center',
  },
  logo: {
    width: 250,
    height: 250,
  },
  formCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    gap: Spacing.lg,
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
  forgot: {
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  forgotText: {
    color: Colors.textSubtle,
    fontWeight: '600',
    fontSize: 13,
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
