import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { MemorySource } from '@/api';
import { theme } from '@/theme';

export function BrandMarkIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Rect
        x={6}
        y={5}
        width={14}
        height={18}
        rx={1.5}
        stroke={theme.colors.inkPrimary}
        strokeWidth={1.5}
      />
      <Path
        d="M12 9H24.5C25.3284 9 26 9.67157 26 10.5V25.5C26 26.3284 25.3284 27 24.5 27H13.5C12.6716 27 12 26.3284 12 25.5V23"
        stroke={theme.colors.forestGreen}
        strokeWidth={1.5}
      />
      <Line
        x1={9.5}
        y1={10}
        x2={16.5}
        y2={10}
        stroke={theme.colors.inkPrimary}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Line
        x1={9.5}
        y1={14}
        x2={14.5}
        y2={14}
        stroke={theme.colors.inkPrimary}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function EmptyNotebookIllustration() {
  return (
    <Svg width={64} height={48} viewBox="0 0 64 48" fill="none">
      <Path
        d="M8 10C8 8.89543 8.89543 8 10 8H30C31.1046 8 32 8.89543 32 10V38C32 39.1046 31.1046 40 30 40H10C8.89543 40 8 39.1046 8 38V10Z"
        fill={theme.colors.canvas}
        stroke={theme.colors.inkPrimary}
        strokeWidth={1.5}
      />
      <Path
        d="M32 10C32 8.89543 32.8954 8 34 8H54C55.1046 8 56 8.89543 56 10V38C56 39.1046 55.1046 40 54 40H34C32.8954 40 32 39.1046 32 38V10Z"
        fill={theme.colors.surfaceCard}
        stroke={theme.colors.inkPrimary}
        strokeWidth={1.5}
      />
      <Line x1={13} y1={16} x2={27} y2={16} stroke={theme.colors.hairline} strokeWidth={1.25} strokeLinecap="round" />
      <Line x1={13} y1={22} x2={27} y2={22} stroke={theme.colors.hairline} strokeWidth={1.25} strokeLinecap="round" />
      <Line x1={13} y1={28} x2={27} y2={28} stroke={theme.colors.hairline} strokeWidth={1.25} strokeLinecap="round" />
      <Line x1={37} y1={16} x2={51} y2={16} stroke={theme.colors.hairline} strokeWidth={1.25} strokeLinecap="round" />
      <Line x1={37} y1={22} x2={51} y2={22} stroke={theme.colors.hairline} strokeWidth={1.25} strokeLinecap="round" />
      <Path
        d="M46 31L53 24L56 27L49 34L45 35L46 31Z"
        fill={theme.colors.amberTint}
        stroke={theme.colors.forestGreen}
        strokeWidth={1.25}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function OfflineDiagram() {
  return (
    <Svg width={72} height={52} viewBox="0 0 72 52" fill="none">
      <Rect
        x={8}
        y={8}
        width={24}
        height={34}
        rx={2}
        fill={theme.colors.surfaceCard}
        stroke={theme.colors.inkPrimary}
        strokeWidth={1.5}
      />
      <Line x1={13} y1={16} x2={27} y2={16} stroke={theme.colors.hairline} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={13} y1={22} x2={25} y2={22} stroke={theme.colors.hairline} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={13} y1={28} x2={22} y2={28} stroke={theme.colors.hairline} strokeWidth={1.5} strokeLinecap="round" />
      <Path
        d="M36 25H42M48 25H54"
        stroke={theme.colors.amberAccent}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeDasharray="2 2"
      />
      <Line x1={43} y1={21} x2={47} y2={29} stroke={theme.colors.amberAccent} strokeWidth={1.5} strokeLinecap="round" />
      <Circle cx={60} cy={25} r={5} fill={theme.colors.amberTint} stroke={theme.colors.amberAccent} strokeWidth={1.5} />
    </Svg>
  );
}

export function Card({
  children,
  variant = 'outlined',
  style,
}: {
  children: React.ReactNode;
  variant?: 'outlined' | 'filled';
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        styles.card,
        variant === 'filled' ? styles.cardFilled : styles.cardOutlined,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  loading = false,
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed && !disabled && styles.pressed,
        (disabled || loading) && styles.disabledButton,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={theme.colors.onForestGreen} />
      ) : (
        <>
          {icon}
          <Text style={styles.primaryButtonText}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  style,
}: {
  label: string;
  onPress: () => void;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed, style]}
    >
      <Text style={styles.secondaryButtonText}>{label}</Text>
    </Pressable>
  );
}

export function DestructiveButton({
  label,
  onPress,
  loading = false,
  style,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.destructiveButton, pressed && styles.pressed, style]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={theme.colors.onErrorContainer} />
      ) : (
        <Text style={styles.destructiveButtonText}>{label}</Text>
      )}
    </Pressable>
  );
}

export function IconButton({
  onPress,
  accessibilityLabel,
  children,
}: {
  onPress: () => void;
  accessibilityLabel: string;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

export function SourceTag({ source }: { source: MemorySource | string }) {
  const normalized = source === 'link' ? 'clip' : source;
  const palette =
    normalized === 'clip'
      ? { bg: theme.colors.tagClip, fg: theme.colors.onTagClip }
      : normalized === 'voice'
        ? { bg: theme.colors.tagVoice, fg: theme.colors.onTagVoice }
        : { bg: theme.colors.tagNote, fg: theme.colors.onTagNote };

  return (
    <View style={[styles.sourceTag, { backgroundColor: palette.bg }]}>
      <Text style={[styles.sourceTagText, { color: palette.fg }]}>{normalized}</Text>
    </View>
  );
}

export function FormField({
  label,
  rightSlot,
  ...inputProps
}: TextInputProps & {
  label: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputWrapper}>
        <TextInput
          placeholderTextColor={theme.colors.inkSecondary}
          {...inputProps}
          style={[styles.input, rightSlot ? styles.inputWithRight : null, inputProps.style]}
        />
        {rightSlot ? <View style={styles.inputRightSlot}>{rightSlot}</View> : null}
      </View>
    </View>
  );
}

export function formatShortTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace('T', ' ');
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function formatDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function shortMemoryId(id: string): string {
  const clean = id.replace(/-/g, '').slice(0, 6).toUpperCase();
  return `mem_${clean}`;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radius.default,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    padding: theme.spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.hairline,
    ...theme.shadow.card,
  },
  cardOutlined: {
    backgroundColor: theme.colors.surfaceCard,
  },
  cardFilled: {
    backgroundColor: theme.colors.surfacePanel,
  },
  primaryButton: {
    minHeight: theme.spacing.touchMin,
    borderRadius: theme.radius.default,
    backgroundColor: theme.colors.forestGreen,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.onForestTint,
    ...theme.shadow.buttonPrimary,
  },
  primaryButtonText: {
    ...theme.typography.labelLg,
    color: theme.colors.onForestGreen,
  },
  secondaryButton: {
    minHeight: theme.spacing.touchMin,
    borderRadius: theme.radius.default,
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  secondaryButtonText: {
    ...theme.typography.labelLg,
    color: theme.colors.inkPrimary,
  },
  destructiveButton: {
    minHeight: theme.spacing.touchMin,
    borderRadius: theme.radius.default,
    backgroundColor: theme.colors.errorContainer,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destructiveButtonText: {
    ...theme.typography.labelLg,
    color: theme.colors.onErrorContainer,
  },
  iconButton: {
    minWidth: theme.spacing.touchMin,
    minHeight: theme.spacing.touchMin,
    borderRadius: theme.radius.default,
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.94,
  },
  disabledButton: {
    opacity: 0.6,
  },
  sourceTag: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.xs,
  },
  sourceTagText: {
    ...theme.typography.monoSm,
  },
  fieldGroup: {
    gap: theme.spacing.xs,
  },
  fieldLabel: {
    ...theme.typography.labelSm,
    color: theme.colors.inkPrimary,
  },
  inputWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    minHeight: theme.spacing.touchMin,
    backgroundColor: theme.colors.surfaceCard,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderBottomWidth: 2,
    borderRadius: theme.radius.default,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    ...theme.typography.bodyMd,
    color: theme.colors.inkPrimary,
    ...theme.shadow.card,
  },
  inputWithRight: {
    paddingRight: 48,
  },
  inputRightSlot: {
    position: 'absolute',
    right: 0,
    minWidth: theme.spacing.touchMin,
    minHeight: theme.spacing.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
