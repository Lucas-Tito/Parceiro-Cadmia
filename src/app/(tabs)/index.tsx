import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { PlanTabs } from '@/components/plan-tabs';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Callout, PageTitle, Rule, tapFeedback } from '@/components/ui';
import { Fonts, Size, Spacing } from '@/constants/theme';
import {
  listPlanItems,
  listPlans,
  listWorkouts,
  setActivePlan,
  type Plan,
  type WorkoutInfo,
  type WorkoutItem,
} from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber, isToday } from '@/utils/format';

type Workout = WorkoutInfo & { items: WorkoutItem[] };

/** The plan as it is, read-only: tap an exercise to log it and see its history. */
export default function WorkoutsScreen() {
  const db = useSQLiteContext();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [workoutList, setWorkoutList] = useState<WorkoutInfo[]>([]);
  const [items, setItems] = useState<WorkoutItem[]>([]);

  const load = useCallback(async () => {
    const allPlans = await listPlans(db);
    const active = allPlans.find((p) => p.active) ?? allPlans[0];
    setPlans(allPlans);
    if (active) {
      const [found, rows] = await Promise.all([listWorkouts(db, active.id), listPlanItems(db, active.id)]);
      setWorkoutList(found);
      setItems(rows);
    } else {
      setWorkoutList([]);
      setItems([]);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const workouts = useMemo<Workout[]>(
    () =>
      workoutList.map((workout) => ({
        ...workout,
        items: items.filter((item) => item.workout_id === workout.id),
      })),
    [workoutList, items]
  );

  async function choosePlan(plan: Plan) {
    if (plan.active) return;
    tapFeedback();
    await setActivePlan(db, plan.id);
    await load();
  }

  return (
    <ThemedView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <PageTitle top>Treinos</PageTitle>
          {plans.length > 1 && <PlanTabs plans={plans} onSelect={choosePlan} />}
        </View>

        {plans.length === 0 && (
          <ThemedText themeColor="textSecondary" style={styles.detail}>
            Nenhuma divisão ainda. Monte suas divisões e treinos na aba Editar.
          </ThemedText>
        )}

        {workouts.map((workout) => (
          <WorkoutBlock key={workout.id} workout={workout} />
        ))}
      </ScrollView>
    </ThemedView>
  );
}

function WorkoutBlock({ workout }: { workout: Workout }) {
  const theme = useTheme();
  const doneCount = workout.items.filter(
    (item) => item.last_performed_at && isToday(item.last_performed_at)
  ).length;
  return (
    <View style={styles.workout}>
      <View style={styles.workoutHeader}>
        <ThemedText style={styles.workoutName}>{workout.name || 'Sem nome'}</ThemedText>
        {doneCount > 0 && (
          <ThemedText style={[styles.detail, { color: theme.accent }]}>
            {doneCount} de {workout.items.length} hoje
          </ThemedText>
        )}
      </View>
      {workout.notes ? <Callout>{workout.notes}</Callout> : null}
      {workout.items.length === 0 ? (
        <ThemedText themeColor="textSecondary" style={styles.detail}>
          Nenhum exercício neste treino. Adicione na aba Editar.
        </ThemedText>
      ) : (
        <View>
          <Rule />
          {workout.items.map((item) => (
            <View key={item.item_id}>
              <ItemRow item={item} />
              <Rule />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function ItemRow({ item }: { item: WorkoutItem }) {
  const theme = useTheme();
  const doneToday = Boolean(item.last_performed_at && isToday(item.last_performed_at));
  const scheme =
    item.target_sets && item.target_reps ? `${item.target_sets} × ${item.target_reps}` : null;
  const detail = [scheme, item.note].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.exercise_id } })}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.rowText}>
        <ThemedText style={styles.itemName}>{item.exercise_name}</ThemedText>
        {detail ? (
          <ThemedText themeColor="textSecondary" style={styles.detail}>
            {detail}
          </ThemedText>
        ) : null}
      </View>
      <ThemedText style={[styles.weight, doneToday && { color: theme.accent }]}>
        {item.last_weight === null ? '—' : `${formatNumber(item.last_weight)} kg`}
      </ThemedText>
      <Ionicons
        name={doneToday ? 'checkmark-circle' : 'chevron-forward'}
        size={24}
        color={doneToday ? theme.accent : theme.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.six, gap: Spacing.five },
  header: { gap: Spacing.three },
  workout: { gap: Spacing.three },
  workoutHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  workoutName: { fontFamily: Fonts.serif, fontSize: 26, lineHeight: 34, fontWeight: '700', flexShrink: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 72,
    paddingVertical: Spacing.two,
  },
  rowText: { flex: 1, gap: 2 },
  itemName: { fontSize: Size.body, lineHeight: 24, fontWeight: '600' },
  detail: { fontSize: Size.detail, lineHeight: 22 },
  weight: { fontSize: Size.body, lineHeight: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
