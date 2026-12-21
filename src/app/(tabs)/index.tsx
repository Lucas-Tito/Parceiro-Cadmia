import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, tapFeedback } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { listPlanItems, listPlans, setActivePlan, type Plan, type WorkoutItem } from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, formatWeight } from '@/utils/format';

type Workout = {
  id: number;
  letter: string;
  name: string;
  notes: string;
  items: WorkoutItem[];
};

export default function WorkoutsScreen() {
  const db = useSQLiteContext();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [items, setItems] = useState<WorkoutItem[]>([]);

  const load = useCallback(async () => {
    const allPlans = await listPlans(db);
    const active = allPlans.find((p) => p.active) ?? allPlans[0];
    setPlans(allPlans);
    setItems(active ? await listPlanItems(db, active.id) : []);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const workouts = useMemo(() => {
    const result: Workout[] = [];
    for (const item of items) {
      const last = result[result.length - 1];
      if (last?.id === item.workout_id) last.items.push(item);
      else
        result.push({
          id: item.workout_id,
          letter: item.letter,
          name: item.workout_name,
          notes: item.workout_notes,
          items: [item],
        });
    }
    return result;
  }, [items]);

  async function choosePlan(plan: Plan) {
    if (plan.active) return;
    tapFeedback();
    await setActivePlan(db, plan.id);
    await load();
  }

  if (plans.length === 0) {
    return (
      <ThemedView style={styles.empty}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
          Nenhum treino cadastrado ainda.
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {plans.length > 1 && (
          <View style={styles.planRow}>
            {plans.map((plan) => (
              <PlanChip key={plan.id} plan={plan} onPress={() => choosePlan(plan)} />
            ))}
          </View>
        )}
        {workouts.map((workout) => (
          <WorkoutCard key={workout.id} workout={workout} />
        ))}
      </ScrollView>
    </ThemedView>
  );
}

function PlanChip({ plan, onPress }: { plan: Plan; onPress: () => void }) {
  const theme = useTheme();
  const selected = Boolean(plan.active);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: theme.accent, borderColor: theme.accent }
          : { borderColor: theme.border },
      ]}>
      <ThemedText type="smallBold" style={{ color: selected ? theme.onAccent : theme.text }}>
        {plan.name}
      </ThemedText>
    </Pressable>
  );
}

function WorkoutCard({ workout }: { workout: Workout }) {
  const theme = useTheme();
  return (
    <View style={styles.workout}>
      <View style={styles.workoutHeader}>
        <View style={[styles.letter, { backgroundColor: theme.accentSoft }]}>
          {workout.letter ? (
            <ThemedText style={[styles.letterText, { color: theme.accent }]}>{workout.letter}</ThemedText>
          ) : (
            <Ionicons name="repeat" size={18} color={theme.accent} />
          )}
        </View>
        <ThemedText type="default" style={styles.workoutName}>
          {workout.name}
        </ThemedText>
      </View>
      {workout.notes ? (
        <ThemedText type="small" themeColor="textSecondary">
          {workout.notes}
        </ThemedText>
      ) : null}
      <Card style={styles.list}>
        {workout.items.map((item, index) => (
          <ItemRow key={item.item_id} item={item} first={index === 0} />
        ))}
      </Card>
    </View>
  );
}

function ItemRow({ item, first }: { item: WorkoutItem; first: boolean }) {
  const theme = useTheme();
  const target =
    item.target_sets && item.target_reps ? `${item.target_sets}×${item.target_reps}` : null;
  const detail = [target, item.note].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.exercise_id } })}
      style={({ pressed }) => [
        styles.row,
        !first && { borderTopColor: theme.border, borderTopWidth: StyleSheet.hairlineWidth },
        pressed && { opacity: 0.6 },
      ]}>
      <View style={styles.rowBody}>
        <ThemedText style={styles.rowTitle} numberOfLines={1}>
          {item.exercise_name}
        </ThemedText>
        {detail ? (
          <ThemedText type="small" themeColor="textSecondary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
      {item.last_weight !== null && item.last_performed_at !== null ? (
        <View style={styles.rowLast}>
          <ThemedText style={styles.rowWeight}>{formatWeight(item.last_weight)}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {formatDay(item.last_performed_at)}
          </ThemedText>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.four, paddingBottom: Spacing.six },
  planRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
    borderWidth: 1,
  },
  workout: { gap: Spacing.two },
  workoutHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  letter: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontWeight: '800', fontSize: 16 },
  workoutName: { fontWeight: '700', flex: 1 },
  list: { paddingVertical: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  rowBody: { flex: 1, gap: Spacing.half },
  rowTitle: { fontWeight: '600' },
  rowLast: { alignItems: 'flex-end' },
  rowWeight: { fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  emptyText: { textAlign: 'center' },
});
