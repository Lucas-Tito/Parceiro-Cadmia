import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  BottomSheet,
  Button,
  Callout,
  Heading,
  PageTitle,
  Rule,
  tapFeedback,
  TextField,
} from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import {
  createPlan,
  createWorkout,
  deletePlan,
  listPlanItems,
  listPlans,
  listWorkouts,
  renamePlan,
  setActivePlan,
  type Plan,
  type WorkoutInfo,
  type WorkoutItem,
} from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/utils/confirm';
import { formatNumber, isToday } from '@/utils/format';

type Workout = WorkoutInfo & { items: WorkoutItem[] };

/** Which sheet is open: creating a division, or renaming the current one. */
type PlanSheet = { mode: 'create' } | { mode: 'rename'; plan: Plan } | null;

export default function WorkoutsScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [workoutList, setWorkoutList] = useState<WorkoutInfo[]>([]);
  const [items, setItems] = useState<WorkoutItem[]>([]);
  const [sheet, setSheet] = useState<PlanSheet>(null);

  const activePlan = plans.find((p) => p.active) ?? plans[0];

  const load = useCallback(async () => {
    const allPlans = await listPlans(db);
    const active = allPlans.find((p) => p.active) ?? allPlans[0];
    setPlans(allPlans);
    if (active) {
      const [found, rows] = await Promise.all([
        listWorkouts(db, active.id),
        listPlanItems(db, active.id),
      ]);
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

  async function submitPlan(name: string) {
    if (!sheet) return;
    if (sheet.mode === 'create') await createPlan(db, name);
    else await renamePlan(db, sheet.plan.id, name);
    setSheet(null);
    await load();
  }

  async function removePlan(plan: Plan) {
    const ok = await confirm(
      `Apagar a divisão "${plan.name}"?`,
      'Os treinos dela são apagados. Os exercícios e o histórico de séries continuam salvos.'
    );
    if (!ok) return;
    setSheet(null);
    await deletePlan(db, plan.id);
    await load();
  }

  async function addWorkout() {
    if (!activePlan) return;
    const id = await createWorkout(db, activePlan.id, nextLetter(workoutList), '');
    router.push({ pathname: '/workout/[id]', params: { id } });
  }

  return (
    <ThemedView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <PageTitle top>Treinos</PageTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.planRow}>
            {plans.map((plan) => (
              <PlanTab
                key={plan.id}
                plan={plan}
                onPress={() => choosePlan(plan)}
                onLongPress={() => setSheet({ mode: 'rename', plan })}
              />
            ))}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nova divisão"
              hitSlop={8}
              onPress={() => setSheet({ mode: 'create' })}
              style={({ pressed }) => [styles.planTab, styles.planAdd, pressed && styles.pressed]}>
              <Ionicons name="add" size={18} color={theme.textSecondary} />
              {plans.length === 0 && (
                <ThemedText type="smallBold" themeColor="textSecondary">
                  Nova divisão
                </ThemedText>
              )}
            </Pressable>
          </ScrollView>
          {activePlan && (
            <Button
              variant="quiet"
              icon="create-outline"
              label="Renomear ou apagar divisão"
              onPress={() => setSheet({ mode: 'rename', plan: activePlan })}
            />
          )}
        </View>

        {plans.length === 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            Crie uma divisão (por exemplo, &quot;ABC&quot; ou &quot;Divisão 4 dias&quot;) e depois os
            treinos dela.
          </ThemedText>
        )}

        {workouts.map((workout) => (
          <WorkoutBlock key={workout.id} workout={workout} />
        ))}

        {activePlan && (
          <Button variant="quiet" icon="add" label="Novo treino" onPress={addWorkout} />
        )}
      </ScrollView>

      <PlanNameSheet
        sheet={sheet}
        onClose={() => setSheet(null)}
        onSubmit={submitPlan}
        onDelete={removePlan}
      />
    </ThemedView>
  );
}

/** Next free letter after the ones already used (A, B, C…). */
function nextLetter(workouts: WorkoutInfo[]) {
  const used = new Set(workouts.map((w) => w.letter.toUpperCase()));
  for (let code = 65; code <= 90; code++) {
    const letter = String.fromCharCode(code);
    if (!used.has(letter)) return letter;
  }
  return '';
}

function PlanNameSheet({
  sheet,
  onClose,
  onSubmit,
  onDelete,
}: {
  sheet: PlanSheet;
  onClose: () => void;
  onSubmit: (name: string) => void;
  onDelete: (plan: Plan) => void;
}) {
  const [name, setName] = useState('');
  const [lastSheet, setLastSheet] = useState<PlanSheet>(null);
  if (sheet !== lastSheet) {
    setLastSheet(sheet);
    if (sheet) setName(sheet.mode === 'rename' ? sheet.plan.name : '');
  }

  function submit() {
    if (name.trim()) onSubmit(name);
  }

  return (
    <BottomSheet
      visible={sheet !== null}
      onClose={onClose}
      title={sheet?.mode === 'rename' ? 'Divisão' : 'Nova divisão'}>
      <TextField
        autoFocus
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        returnKeyType="done"
        placeholder="Ex.: ABC, Divisão 4 dias"
      />
      <Button
        label={sheet?.mode === 'rename' ? 'Salvar' : 'Criar'}
        onPress={submit}
        disabled={!name.trim()}
      />
      {sheet?.mode === 'rename' && (
        <Button
          variant="quiet"
          icon="trash-outline"
          label="Apagar divisão"
          onPress={() => onDelete(sheet.plan)}
        />
      )}
    </BottomSheet>
  );
}

function PlanTab({
  plan,
  onPress,
  onLongPress,
}: {
  plan: Plan;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const theme = useTheme();
  const selected = Boolean(plan.active);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      onLongPress={onLongPress}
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Editar treino ${workout.letter} ${workout.name}`}
        onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}
        style={({ pressed }) => [styles.workoutHeader, pressed && styles.pressed]}>
        {workout.letter ? (
          <ThemedText style={[styles.workoutLetter, { color: theme.textSecondary }]}>
            {workout.letter}
          </ThemedText>
        ) : null}
        <ThemedText style={styles.workoutName}>{workout.name || 'Sem nome'}</ThemedText>
        {doneCount > 0 && (
          <ThemedText type="small" style={{ color: theme.accent }}>
            {doneCount}/{workout.items.length} hoje
          </ThemedText>
        )}
        <Ionicons name="create-outline" size={18} color={theme.textSecondary} />
      </Pressable>
      {workout.notes ? <Callout>{workout.notes}</Callout> : null}
      {workout.items.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nenhum exercício. Toque no nome do treino para adicionar.
        </ThemedText>
      ) : (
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
      )}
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
  pressed: { opacity: 0.6 },
  content: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.six, gap: Spacing.five },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginTop: Spacing.two },
  planTab: { paddingVertical: Spacing.one, borderBottomWidth: 2 },
  planAdd: { flexDirection: 'row', alignItems: 'center', gap: 4, borderBottomColor: 'transparent' },
  workout: { gap: Spacing.three },
  workoutHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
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
