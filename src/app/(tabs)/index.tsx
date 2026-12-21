import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Callout, Heading, PageTitle, Rule, tapFeedback } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { listPlanItems, listPlans, setActivePlan, type Plan, type WorkoutItem } from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber, isToday } from '@/utils/format';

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

  return (
    <ThemedView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <PageTitle top>Treinos</PageTitle>
          {plans.length > 1 && (
            <View style={styles.planRow}>
              {plans.map((plan) => (
                <PlanTab key={plan.id} plan={plan} onPress={() => choosePlan(plan)} />
              ))}
            </View>
          )}
        </View>
        {plans.length === 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            Nenhum treino cadastrado ainda.
          </ThemedText>
        )}
        {workouts.map((workout) => (
          <WorkoutBlock key={workout.id} workout={workout} />
        ))}
      </ScrollView>
    </ThemedView>
  );
}

function PlanTab({ plan, onPress }: { plan: Plan; onPress: () => void }) {
  const theme = useTheme();
  const selected = Boolean(plan.active);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.planTab, { borderBottomColor: selected ? theme.text : 'transparent' }]}>
      <ThemedText type="smallBold" themeColor={selected ? 'text' : 'textSecondary'}>
        {plan.name}
      </ThemedText>
    </Pressable>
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
        {workout.letter ? (
          <ThemedText style={[styles.workoutLetter, { color: theme.textSecondary }]}>
            {workout.letter}
          </ThemedText>
        ) : null}
        <ThemedText style={styles.workoutName}>{workout.name}</ThemedText>
        {doneCount > 0 && (
          <ThemedText type="small" style={{ color: theme.accent }}>
            {doneCount}/{workout.items.length} hoje
          </ThemedText>
        )}
      </View>
      {workout.notes ? <Callout>{workout.notes}</Callout> : null}
      <View>
        <View style={styles.tableHeader}>
          <Heading style={styles.colName}>Exercício</Heading>
          <Heading style={styles.colScheme}>Séries</Heading>
          <Heading style={styles.colLast}>Último</Heading>
        </View>
        <Rule />
        {workout.items.map((item) => (
          <View key={item.item_id}>
            <ItemRow item={item} />
            <Rule />
          </View>
        ))}
      </View>
    </View>
  );
}

function ItemRow({ item }: { item: WorkoutItem }) {
  const theme = useTheme();
  const scheme = item.target_sets && item.target_reps ? `${item.target_sets}×${item.target_reps}` : '—';
  const doneToday = Boolean(item.last_performed_at && isToday(item.last_performed_at));
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.exercise_id } })}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.colName}>
        <View style={styles.nameLine}>
          {doneToday && <Ionicons name="checkmark-circle" size={16} color={theme.accent} />}
          <ThemedText style={styles.itemName}>{item.exercise_name}</ThemedText>
        </View>
        {item.note ? (
          <ThemedText type="small" themeColor="textSecondary">
            {item.note}
          </ThemedText>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={[styles.colScheme, styles.tabular]}>
        {scheme}
      </ThemedText>
      <ThemedText type="small" style={[styles.colLast, styles.tabular]}>
        {item.last_weight === null ? '—' : `${formatNumber(item.last_weight)} kg`}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.six, gap: Spacing.five },
  planRow: { flexDirection: 'row', gap: Spacing.three, marginTop: Spacing.two },
  planTab: { paddingVertical: Spacing.one, borderBottomWidth: 2 },
  workout: { gap: Spacing.three },
  workoutHeader: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  workoutLetter: { fontFamily: Fonts.serif, fontSize: 22, lineHeight: 28, fontWeight: '700' },
  workoutName: { fontFamily: Fonts.serif, fontSize: 22, lineHeight: 28, fontWeight: '700', flex: 1 },
  tableHeader: { flexDirection: 'row', gap: Spacing.two, paddingBottom: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two + 2,
    marginHorizontal: -Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  colName: { flex: 1, gap: 2 },
  colScheme: { width: 52 },
  colLast: { width: 64, textAlign: 'right' },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemName: { fontSize: 15, lineHeight: 22 },
  tabular: { fontVariant: ['tabular-nums'] },
});
