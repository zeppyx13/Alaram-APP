import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/constants/theme';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)/home');
}

export default function RegisterScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <Pressable style={styles.back} onPress={goBack} hitSlop={12} accessibilityLabel="Kembali">
        <Ionicons name="arrow-back" size={24} color={Colors.primary} />
      </Pressable>

      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Start scanning your way out of bed.</Text>
        </View>

        <View style={styles.formCard}>
          <View style={styles.inputPlaceholder}>
            <Text style={styles.placeholderText}>Name</Text>
          </View>
          <View style={styles.inputPlaceholder}>
            <Text style={styles.placeholderText}>Email</Text>
          </View>
          <View style={styles.inputPlaceholder}>
            <Text style={styles.placeholderText}>Password</Text>
          </View>

          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>Sign Up</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/(auth)/login" style={styles.link}>
            Log in
          </Link>
        </View>
      </View>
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
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
    gap: Spacing.xxl,
  },
  header: {
    gap: Spacing.sm,
    alignItems: 'center',
  },
  title: {
    color: Colors.primary,
    fontSize: 36,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textSubtle,
    fontSize: 16,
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
  inputPlaceholder: {
    backgroundColor: Colors.surfaceSoft,
    borderRadius: Radius.md,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  placeholderText: {
    color: Colors.textSubtle,
    fontSize: 15,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  buttonText: {
    color: Colors.darkBrown,
    fontSize: 16,
    fontWeight: '700',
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
