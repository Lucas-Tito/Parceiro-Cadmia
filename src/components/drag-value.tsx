import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { tickFeedback } from '@/components/ui';
import { Size, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber, parseDecimal } from '@/utils/format';

type Props = {
  value: number;
  onChange: (value: number) => void;
  /** How much one notch changes the value. */
  step: number;
  /** Finger distance, in points, for one notch. */
  pixelsPerStep: number;
  min: number;
  unit: string;
  /** Spoken name, such as "Peso". */
  label: string;
  decimal?: boolean;
};

const REPEAT_DELAY_MS = 350;
const REPEAT_EVERY_MS = 90;

/**
 * A big number changed by dragging sideways anywhere on the band (right adds, left
 * subtracts), with a tick felt at each notch. The − and + buttons change one notch and
 * repeat while held. Holding the number opens the keyboard, for a big jump.
 */
export function DragValue({ value, onChange, step, pixelsPerStep, min, unit, label, decimal }: Props) {
  const theme = useTheme();
  const [dragging, setDragging] = useState(false);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');

  // The gesture handlers are created once, so they read the current props from here.
  const latest = useRef({ value, onChange, step, pixelsPerStep, min });
  useEffect(() => {
    latest.current = { value, onChange, step, pixelsPerStep, min };
  });
  const drag = useRef({ startValue: 0, notches: 0 });
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);

  const responder = useMemo(() => {
    const isSideways = (dx: number, dy: number) => Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy);
    return PanResponder.create({
      // Capture, so a drag that starts on the − or + button still moves the value.
      onMoveShouldSetPanResponderCapture: (_, g) => isSideways(g.dx, g.dy),
      onMoveShouldSetPanResponder: (_, g) => isSideways(g.dx, g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        drag.current = { startValue: latest.current.value, notches: 0 };
        setDragging(true);
      },
      onPanResponderMove: (_, g) => {
        const { step, pixelsPerStep, min, onChange } = latest.current;
        const notches = Math.trunc(g.dx / pixelsPerStep);
        if (notches === drag.current.notches) return;
        drag.current.notches = notches;
        const next = clamp(drag.current.startValue + notches * step, min);
        if (next !== latest.current.value) {
          tickFeedback();
          onChange(next);
        }
      },
      onPanResponderRelease: () => setDragging(false),
      onPanResponderTerminate: () => setDragging(false),
    });
  }, []);

  useEffect(() => () => stopRepeat(), []);

  function nudge(direction: 1 | -1) {
    const { value, step, min, onChange } = latest.current;
    const next = clamp(value + direction * step, min);
    if (next === value) return;
    tickFeedback();
    onChange(next);
  }

  function startRepeat(direction: 1 | -1) {
    stopRepeat();
    repeat.current = setInterval(() => nudge(direction), REPEAT_EVERY_MS);
  }

  function stopRepeat() {
    if (repeat.current) clearInterval(repeat.current);
    repeat.current = null;
  }

  function startTyping() {
    setText(formatNumber(value));
    setTyping(true);
  }

  function finishTyping() {
    const typed = parseDecimal(text);
    if (typed !== null) onChange(clamp(decimal ? typed : Math.round(typed), min));
    setTyping(false);
  }

  return (
    <View
      {...responder.panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: `${formatNumber(value)} ${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => nudge(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
      style={[
        styles.band,
        { backgroundColor: theme.backgroundElement, borderColor: dragging ? theme.accent : 'transparent' },
      ]}>
      <StepButton
        icon="remove"
        label={`Diminuir ${label.toLowerCase()}`}
        onPress={() => nudge(-1)}
        onLongPress={() => startRepeat(-1)}
        onPressOut={stopRepeat}
      />
      <Pressable
        style={styles.center}
        onLongPress={startTyping}
        delayLongPress={REPEAT_DELAY_MS}
        accessibilityHint="Segure para digitar">
        {typing ? (
          <TextInput
            autoFocus
            value={text}
            onChangeText={setText}
            onBlur={finishTyping}
            onSubmitEditing={finishTyping}
            keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
            selectTextOnFocus
            style={[styles.number, styles.numberInput, { color: theme.text, borderColor: theme.accent }]}
          />
        ) : (
          <ThemedText style={[styles.number, dragging && { color: theme.accent }]}>
            {formatNumber(value)}
          </ThemedText>
        )}
        <ThemedText themeColor="textSecondary" style={styles.unit}>
          {unit}
        </ThemedText>
      </Pressable>
      <StepButton
        icon="add"
        label={`Aumentar ${label.toLowerCase()}`}
        onPress={() => nudge(1)}
        onLongPress={() => startRepeat(1)}
        onPressOut={stopRepeat}
      />
    </View>
  );
}

function StepButton({
  icon,
  label,
  onPress,
  onLongPress,
  onPressOut,
}: {
  icon: 'add' | 'remove';
  label: string;
  onPress: () => void;
  onLongPress: () => void;
  onPressOut: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressOut={onPressOut}
      delayLongPress={REPEAT_DELAY_MS}
      style={({ pressed }) => [
        styles.stepButton,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.background },
      ]}>
      <Ionicons name={icon} size={32} color={theme.text} />
    </Pressable>
  );
}

/** Rounds away float noise (0.1 + 0.2) and keeps the value at or above the minimum. */
function clamp(value: number, min: number) {
  return Math.max(min, Math.round(value * 100) / 100);
}

const styles = StyleSheet.create({
  band: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: 16,
    borderWidth: 2,
    // On web, dragging with the mouse would otherwise select the text.
    userSelect: 'none',
  },
  center: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: Spacing.two,
    minHeight: 72,
    paddingTop: Spacing.two,
  },
  number: {
    fontSize: 52,
    lineHeight: 60,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  numberInput: { minWidth: 110, textAlign: 'center', borderBottomWidth: 2, padding: 0 },
  unit: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  stepButton: {
    width: 64,
    height: 64,
    minHeight: Size.touch,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
