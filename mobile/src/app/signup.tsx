import { Link, useRouter } from 'expo-router';
import { CheckCircle2, Circle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField, PrimaryButton } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { theme } from '@/theme';

export default function SignUpScreen() {
  const router = useRouter();
  const { signUp } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const hasMinLen = password.length >= 10;
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    const result = await signUp(name, email, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not create account.');
      return;
    }
    router.replace('/loading');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.monoBrand}>RecallOS</Text>
          <Text style={styles.headline}>Create account</Text>
        </View>

        <View style={styles.formSection}>
          <FormField
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="Mira Kapoor"
            autoComplete="name"
          />

          <FormField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="mira@recallos.local"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />

          <View style={styles.passwordGroup}>
            <FormField
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Create a strong password"
              secureTextEntry
              autoCapitalize="none"
            />

            <View style={styles.checklistPanel} accessibilityLabel="Password requirements">
              <RequirementItem met={hasMinLen} label="min 10 chars" />
              <RequirementItem met={hasNumber} label="1 number" />
              <RequirementItem met={hasSymbol} label="1 symbol" />
            </View>
          </View>

          {error ? (
            <View accessibilityRole="alert" style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          <PrimaryButton label="Create account" onPress={handleSubmit} loading={submitting} />
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Already registered? </Text>
            <Link href="/login" asChild>
              <Pressable accessibilityRole="link" style={styles.switchLinkTouch}>
                <Text style={styles.switchLink}>Sign in</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

function RequirementItem({ met, label }: { met: boolean; label: string }) {
  const color = met ? theme.colors.forestGreen : theme.colors.inkSecondary;
  return (
    <View style={styles.reqItem}>
      {met ? (
        <CheckCircle2 size={15} color={color} strokeWidth={2} />
      ) : (
        <Circle size={15} color={color} strokeWidth={1.75} />
      )}
      <Text style={[styles.reqText, { color }]}>{label}</Text>
    </View>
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
    paddingTop: theme.spacing.sm,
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
    paddingVertical: theme.spacing.md,
  },
  passwordGroup: {
    gap: theme.spacing.sm,
  },
  checklistPanel: {
    backgroundColor: theme.colors.surfacePanel,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  reqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  reqText: {
    ...theme.typography.monoSm,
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
    gap: theme.spacing.sm,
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
