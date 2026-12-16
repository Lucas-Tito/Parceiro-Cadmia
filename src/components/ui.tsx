import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import type { ComponentProps, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Light vibration on the phone; nothing on web. */
export function tapFeedback() {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'ghost' | 'danger';
  icon?: IconName;
  size?: 'regular' | 'large';
};

export function Button({
  label,
  onPress,
  disabled,
  variant = 'primary',
  icon,
  size = 'regular',
}: ButtonProps) {
  const theme = useTheme();
  const background = variant === 'primary' ? theme.accent : 'transparent';
  const foreground =
    variant === 'primary' ? theme.onAccent : variant === 'danger' ? theme.danger : theme.accent;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        size === 'large' && styles.buttonLarge,
        { backgroundColor: background },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.75 },
      ]}>
      {icon && <Ionicons name={icon} size={size === 'large' ? 22 : 18} color={foreground} />}
      <ThemedText
        type={size === 'large' ? 'default' : 'smallBold'}
        style={[{ color: foreground }, size === 'large' && styles.buttonLargeText]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function TextField({ style, ...props }: TextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }, style]}
      {...props}
    />
  );
}

export function Card({ style, highlight, ...props }: ViewProps & { highlight?: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: highlight ? theme.accentSoft : theme.backgroundElement },
        style,
      ]}
      {...props}
    />
  );
}

/** Round floating "+" button anchored to the bottom right of the screen. */
export function Fab({ onPress, label }: { onPress: () => void; label: string }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.fab,
        { backgroundColor: theme.accent },
        pressed && { transform: [{ scale: 0.94 }] },
      ]}>
      <Ionicons name="add" size={30} color={theme.onAccent} />
    </Pressable>
  );
}

type StepperProps = {
  label: string;
  unit?: string;
  value: string;
  onChangeText: (text: string) => void;
  step: number;
  min?: number;
  keyboardType: 'decimal-pad' | 'number-pad';
};

/** Number field with − and + buttons, so the common case needs no typing. */
export function Stepper({ label, unit, value, onChangeText, step, min = 0, keyboardType }: StepperProps) {
  const theme = useTheme();

  function bump(direction: 1 | -1) {
    const current = Number(value.replace(',', '.')) || 0;
    const next = Math.max(min, Math.round((current + direction * step) * 100) / 100);
    tapFeedback();
    onChangeText(String(next).replace('.', ','));
  }

  return (
    <View style={styles.stepper}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.stepperLabel}>
        {unit ? `${label} (${unit})` : label}
      </ThemedText>
      <View style={[styles.stepperRow, { backgroundColor: theme.backgroundElement }]}>
        <StepperButton icon="remove" onPress={() => bump(-1)} label={`Diminuir ${label}`} />
        <View style={styles.stepperValue}>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            keyboardType={keyboardType}
            selectTextOnFocus
            placeholder="0"
            placeholderTextColor={theme.textSecondary}
            style={[styles.stepperInput, { color: theme.text }]}
          />
        </View>
        <StepperButton icon="add" onPress={() => bump(1)} label={`Aumentar ${label}`} />
      </View>
    </View>
  );
}

function StepperButton({ icon, onPress, label }: { icon: IconName; onPress: () => void; label: string }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.stepperButton,
        { backgroundColor: theme.background },
        pressed && { opacity: 0.6 },
      ]}>
      <Ionicons name={icon} size={22} color={theme.accent} />
    </Pressable>
  );
}

/** Panel that slides up from the bottom, over a dimmed screen. */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.sheetBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.backgroundElement, paddingBottom: Spacing.four + insets.bottom },
          ]}>
          <View style={[styles.sheetHandle, { backgroundColor: theme.border }]} />
          <ThemedText type="smallBold" style={styles.sheetTitle}>
            {title}
          </ThemedText>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingVertical: Spacing.two + Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLarge: { paddingVertical: Spacing.three, borderRadius: 18 },
  buttonLargeText: { fontWeight: '700', fontSize: 17 },
  input: {
    fontSize: 16,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  card: { padding: Spacing.three, borderRadius: 20, gap: Spacing.one },
  fab: {
    position: 'absolute',
    right: Spacing.four,
    bottom: Spacing.four,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 16px rgba(0, 0, 0, 0.25)',
  },
  stepper: { flex: 1, gap: Spacing.one },
  stepperLabel: { textAlign: 'center' },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    padding: Spacing.two,
    gap: Spacing.one,
  },
  stepperButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: { flex: 1, alignItems: 'center' },
  stepperInput: {
    width: '100%',
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '700',
    paddingVertical: 0,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  sheetHandle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3 },
  sheetTitle: { fontSize: 18 },
});
