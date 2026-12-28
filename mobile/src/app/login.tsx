import { Link, useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField, PrimaryButton } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { theme } from '@/theme';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    const result = await signIn(email, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? 'Invalid email or password.');
      return;
    }
    router.replace('/loading');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.monoBrand}>RecallOS</Text>
          <Text style={styles.headline}>Sign in</Text>
        </View>

        <View style={styles.formSection}>
          <FormField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="name@workspace.org"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />

          <FormField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter password"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            rightSlot={
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                accessibilityRole="button"
                accessibilityLabel="Toggle password visibility"
                style={styles.eyeButton}
              >
                {showPassword ? (
                  <EyeOff size={20} color={theme.colors.inkSecondary} strokeWidth={1.75} />
                ) : (
                  <Eye size={20} color={theme.colors.inkSecondary} strokeWidth={1.75} />
                )}
              </Pressable>
            }
          />

          {error ? (
            <View accessibilityRole="alert" style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          <PrimaryButton
            label="Sign in to RecallOS"
            onPress={handleSubmit}
            loading={submitting}
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Don&apos;t have an account? </Text>
            <Link href="/signup" asChild>
              <Pressable accessibilityRole="link" style={styles.switchLinkTouch}>
                <Text style={styles.switchLink}>Sign up</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing.pageMargin,
    paddingVertical: theme.spacing.xl,
    justifyContent: 'space-between',
  },
  header: {
    paddingTop: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  monoBrand: {
    ...theme.typography.monoSm,
    color: theme.colors.inkSecondary,
  },
  headline: {
    ...theme.typography.headlineLg,
    color: theme.colors.inkPrimary,
  },
  formSection: {
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.lg,
  },
  eyeButton: {
    minWidth: theme.spacing.touchMin,
    minHeight: theme.spacing.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    backgroundColor: theme.colors.errorContainer,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  errorText: {
    ...theme.typography.bodySm,
    color: theme.colors.onErrorContainer,
  },
  footer: {
    gap: theme.spacing.md,
  },
  switchRow: {
    minHeight: theme.spacing.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchText: {
    ...theme.typography.bodySm,
    color: theme.colors.inkSecondary,
  },
  switchLinkTouch: {
    minHeight: theme.spacing.touchMin,
    justifyContent: 'center',
  },
  switchLink: {
    ...theme.typography.labelSm,
    color: theme.colors.forestGreen,
    textDecorationLine: 'underline',
  },
});
