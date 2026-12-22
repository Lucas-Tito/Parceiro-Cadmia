import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Fonts, MaxContentWidth, Size, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Light vibration on the phone; nothing on web. */
export function tapFeedback() {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/** The small "tick" felt while dragging a value. */
export function tickFeedback() {
  if (Platform.OS !== 'web') Haptics.selectionAsync();
}

/** Stronger confirmation, for logging a set. */
export function successFeedback() {
  if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

/** Big serif page title, like the title of a Notion page. `top` clears the status bar. */
export function PageTitle({ children, top }: { children: ReactNode; top?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <ThemedText
      style={[styles.pageTitle, top && { paddingTop: insets.top + Spacing.four }]}
      accessibilityRole="header">
      {children}
    </ThemedText>
  );
}

/** Small uppercase label that opens a block, such as a muscle group or a day. */
export function Heading({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <ThemedText themeColor="textSecondary" style={[styles.heading, style]}>
      {children}
    </ThemedText>
  );
}

/** Gray box with an icon, like a Notion callout. */
export function Callout({
  icon = 'information-circle-outline',
  children,
}: {
  icon?: IconName;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.callout, { backgroundColor: theme.backgroundElement }]}>
      <Ionicons name={icon} size={20} color={theme.textSecondary} style={styles.calloutIcon} />
      <ThemedText style={[styles.body, styles.flex]}>{children}</ThemedText>
    </View>
  );
}

/** Section that starts closed and opens on tap, like a Notion toggle. */
export function Toggle({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.toggleHeader, pressed && styles.pressed]}>
        <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={20} color={theme.textSecondary} />
        <ThemedText style={styles.toggleTitle}>{title}</ThemedText>
      </Pressable>
      {open && <View style={styles.toggleBody}>{children}</View>}
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** primary: filled accent; outline: bordered; quiet: gray text only. */
  variant?: 'primary' | 'outline' | 'quiet';
  icon?: IconName;
};

export function Button({ label, onPress, disabled, variant = 'primary', icon }: ButtonProps) {
  const theme = useTheme();
  const foreground =
    variant === 'primary' ? theme.onAccent : variant === 'outline' ? theme.text : theme.textSecondary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && { backgroundColor: theme.accent },
        variant === 'outline' && { borderWidth: 1, borderColor: theme.border },
        variant === 'quiet' && styles.buttonQuiet,
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.6 },
      ]}>
      {icon && <Ionicons name={icon} size={22} color={foreground} />}
      <ThemedText style={[styles.buttonLabel, { color: foreground }]}>{label}</ThemedText>
    </Pressable>
  );
}

export function TextField({ style, ...props }: TextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      style={[styles.input, { color: theme.text, borderColor: theme.border }, style]}
      {...props}
    />
  );
}

/** Thin horizontal line between rows. */
export function Rule() {
  const theme = useTheme();
  return <View style={[styles.rule, { backgroundColor: theme.border }]} />;
}

/** Two or more options side by side, one selected, like iOS's segmented control. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: theme.backgroundElement }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && { backgroundColor: theme.background }]}>
            <ThemedText
              style={[styles.segmentLabel, { color: selected ? theme.text : theme.textSecondary }]}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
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
            {
              backgroundColor: theme.background,
              borderColor: theme.border,
              paddingBottom: Spacing.four + insets.bottom,
            },
          ]}>
          <View style={[styles.sheetHandle, { backgroundColor: theme.border }]} />
          <ThemedText style={styles.sheetTitle}>{title}</ThemedText>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  body: { fontSize: Size.body, lineHeight: 24 },
  pageTitle: {
    fontFamily: Fonts.serif,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '700',
    paddingTop: Spacing.three,
  },
  heading: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  callout: {
    flexDirection: 'row',
    gap: Spacing.two + 2,
    padding: Spacing.three,
    borderRadius: 10,
  },
  calloutIcon: { marginTop: 2 },
  toggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: Size.touch,
  },
  toggleTitle: { fontSize: Size.body, lineHeight: 24, fontWeight: '700' },
  toggleBody: { gap: Spacing.three, paddingBottom: Spacing.two },
  button: {
    flexDirection: 'row',
    gap: Spacing.two,
    minHeight: Size.touch,
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonQuiet: { paddingHorizontal: 0, justifyContent: 'flex-start' },
  buttonLabel: { fontSize: Size.body, lineHeight: 24, fontWeight: '700' },
  input: {
    fontSize: Size.body,
    minHeight: Size.touch,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 10,
    borderWidth: 1,
  },
  rule: { height: StyleSheet.hairlineWidth },
  segmented: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  segment: {
    flex: 1,
    minHeight: 48,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: { fontSize: Size.body, lineHeight: 24, fontWeight: '700' },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  sheetHandle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3 },
  sheetTitle: { fontFamily: Fonts.serif, fontSize: 24, lineHeight: 32, fontWeight: '700' },
});
