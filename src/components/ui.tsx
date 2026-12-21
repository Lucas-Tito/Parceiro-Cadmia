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
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Light vibration on the phone; nothing on web. */
export function tapFeedback() {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
    <ThemedText type="smallBold" themeColor="textSecondary" style={[styles.heading, style]}>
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
      <Ionicons name={icon} size={16} color={theme.textSecondary} style={styles.calloutIcon} />
      <ThemedText type="small" style={styles.flex}>
        {children}
      </ThemedText>
    </View>
  );
}

/** "Label    value" line, like the properties under a Notion page title. */
export function Property({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.property}>
      <View style={styles.propertyLabel}>
        <Ionicons name={icon} size={15} color={theme.textSecondary} />
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
      </View>
      <ThemedText type="small" style={styles.flex}>
        {children}
      </ThemedText>
    </View>
  );
}

/** Section that starts closed and opens on tap, like a Notion toggle. */
export function Toggle({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.toggle}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.toggleHeader, pressed && styles.pressed]}>
        <Ionicons name={open ? 'caret-down' : 'caret-forward'} size={14} color={theme.textSecondary} />
        <ThemedText type="smallBold">{title}</ThemedText>
      </Pressable>
      {open && <View style={styles.toggleBody}>{children}</View>}
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'quiet';
  icon?: IconName;
};

/** Primary is a filled accent button; quiet is a gray text action such as "+ Adicionar série". */
export function Button({ label, onPress, disabled, variant = 'primary', icon }: ButtonProps) {
  const theme = useTheme();
  const primary = variant === 'primary';
  const foreground = primary ? theme.onAccent : theme.textSecondary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary ? { backgroundColor: theme.accent } : styles.buttonQuiet,
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.6 },
      ]}>
      {icon && <Ionicons name={icon} size={18} color={foreground} />}
      <ThemedText type="smallBold" style={{ color: foreground }}>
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
  pageTitle: {
    fontFamily: Fonts.serif,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700',
    paddingTop: Spacing.three,
    paddingBottom: Spacing.one,
  },
  heading: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  callout: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.two + Spacing.one,
    borderRadius: 6,
  },
  calloutIcon: { marginTop: 2 },
  property: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two, paddingVertical: 3 },
  propertyLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, width: 104 },
  toggle: { gap: Spacing.two },
  toggleHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: Spacing.one },
  toggleBody: { paddingLeft: 20, gap: Spacing.two },
  button: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonQuiet: { paddingHorizontal: 0, justifyContent: 'flex-start' },
  input: {
    fontSize: 16,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: 6,
    borderWidth: 1,
  },
  rule: { height: StyleSheet.hairlineWidth },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  sheetHandle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2 },
  sheetTitle: { fontFamily: Fonts.serif, fontSize: 20, lineHeight: 28, fontWeight: '700' },
});
