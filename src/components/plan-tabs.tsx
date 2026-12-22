import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Size, Spacing } from '@/constants/theme';
import type { Plan } from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';

/** The divisions side by side; the active one is filled. Scrolls sideways when they do not fit. */
export function PlanTabs({
  plans,
  onSelect,
  onLongPress,
  onAdd,
}: {
  plans: Plan[];
  onSelect: (plan: Plan) => void;
  onLongPress?: (plan: Plan) => void;
  onAdd?: () => void;
}) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // Bleeds to the screen edges while the first chip stays aligned with the page text.
      style={styles.bleed}
      contentContainerStyle={styles.row}>
      {plans.map((plan) => {
        const selected = Boolean(plan.active);
        return (
          <Pressable
            key={plan.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onSelect(plan)}
            onLongPress={onLongPress ? () => onLongPress(plan) : undefined}
            style={({ pressed }) => [
              styles.chip,
              selected
                ? { backgroundColor: theme.text, borderColor: theme.text }
                : { borderColor: theme.border },
              pressed && styles.pressed,
            ]}>
            <ThemedText style={[styles.label, { color: selected ? theme.background : theme.text }]}>
              {plan.name}
            </ThemedText>
          </Pressable>
        );
      })}
      {onAdd && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nova divisão"
          onPress={onAdd}
          style={({ pressed }) => [styles.chip, { borderColor: theme.border }, pressed && styles.pressed]}>
          <Ionicons name="add" size={22} color={theme.textSecondary} />
          <ThemedText themeColor="textSecondary" style={styles.label}>
            Nova divisão
          </ThemedText>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -Spacing.four, flexGrow: 0 },
  row: { paddingHorizontal: Spacing.four, gap: Spacing.two },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 48,
    paddingHorizontal: Spacing.three + 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: { fontSize: Size.detail, lineHeight: 22, fontWeight: '700' },
  pressed: { opacity: 0.6 },
});
