import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ExerciseSheet } from '@/components/exercise-sheet';
import { PlanTabs } from '@/components/plan-tabs';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  BottomSheet,
  Button,
  Heading,
  PageTitle,
  Rule,
  Segmented,
  tapFeedback,
  TextField,
} from '@/components/ui';
import { Size, Spacing } from '@/constants/theme';
import {
  createExercise,
  createPlan,
  createWorkout,
  deleteExercise,
  deletePlan,
  listExercises,
  listPlans,
  listWorkouts,
  renamePlan,
  setActivePlan,
  updateExercise,
  type ExerciseSummary,
  type Plan,
  type WorkoutInfo,
} from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/utils/confirm';

type Section = 'workouts' | 'exercises';

/** Where the plan is built: divisions, their workouts, and the exercise list. */
export default function EditScreen() {
  const [section, setSection] = useState<Section>('workouts');
  return (
    <ThemedView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <PageTitle top>Editar</PageTitle>
          <Segmented
            value={section}
            onChange={setSection}
            options={[
              { value: 'workouts', label: 'Treinos' },
              { value: 'exercises', label: 'Exercícios' },
            ]}
          />
        </View>
        {section === 'workouts' ? <WorkoutsEditor /> : <ExercisesEditor />}
      </ScrollView>
    </ThemedView>
  );
}

/** Which sheet is open: creating a division, or renaming the current one. */
type PlanSheet = { mode: 'create' } | { mode: 'rename'; plan: Plan } | null;

function WorkoutsEditor() {
  const db = useSQLiteContext();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutInfo[]>([]);
  const [sheet, setSheet] = useState<PlanSheet>(null);
  const activePlan = plans.find((p) => p.active) ?? plans[0];

  const load = useCallback(async () => {
    const allPlans = await listPlans(db);
    const active = allPlans.find((p) => p.active) ?? allPlans[0];
    setPlans(allPlans);
    setWorkouts(active ? await listWorkouts(db, active.id) : []);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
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
    const id = await createWorkout(db, activePlan.id, '');
    router.push({ pathname: '/workout/[id]', params: { id } });
  }

  return (
    <View style={styles.section}>
      <PlanTabs
        plans={plans}
        onSelect={choosePlan}
        onLongPress={(plan) => setSheet({ mode: 'rename', plan })}
        onAdd={() => setSheet({ mode: 'create' })}
      />
      {activePlan ? (
        <>
          <Button
            variant="quiet"
            icon="create-outline"
            label={`Renomear ou apagar "${activePlan.name}"`}
            onPress={() => setSheet({ mode: 'rename', plan: activePlan })}
          />
          <View>
            <Rule />
            {workouts.map((workout) => (
              <View key={workout.id}>
                <EditRow
                  title={workout.name || 'Sem nome'}
                  detail={countLabel(workout.exercise_count)}
                  onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}
                />
                <Rule />
              </View>
            ))}
          </View>
          <Button variant="outline" icon="add" label="Novo treino" onPress={addWorkout} />
        </>
      ) : (
        <ThemedText themeColor="textSecondary" style={styles.detail}>
          Crie uma divisão (por exemplo, &quot;ABC&quot; ou &quot;Divisão 4 dias&quot;) e depois os
          treinos dela.
        </ThemedText>
      )}
      <PlanNameSheet
        sheet={sheet}
        onClose={() => setSheet(null)}
        onSubmit={submitPlan}
        onDelete={removePlan}
      />
    </View>
  );
}

function countLabel(count: number) {
  if (count === 0) return 'Nenhum exercício';
  return count === 1 ? '1 exercício' : `${count} exercícios`;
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

/** Which exercise sheet is open: a new one, or editing an existing exercise. */
type ExerciseSheetState = { mode: 'create' } | { mode: 'edit'; exercise: ExerciseSummary } | null;

function ExercisesEditor() {
  const db = useSQLiteContext();
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [sheet, setSheet] = useState<ExerciseSheetState>(null);

  const load = useCallback(async () => {
    setExercises(await listExercises(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // The query already orders by muscle group, so consecutive rows form each group.
  const groups = useMemo(() => {
    const result: { title: string; data: ExerciseSummary[] }[] = [];
    for (const exercise of exercises) {
      const title = exercise.group_name ?? 'Outros';
      const last = result[result.length - 1];
      if (last?.title === title) last.data.push(exercise);
      else result.push({ title, data: [exercise] });
    }
    return result;
  }, [exercises]);

  async function submit(name: string, groupId: number | null) {
    if (!sheet) return;
    if (sheet.mode === 'create') await createExercise(db, name, groupId);
    else await updateExercise(db, sheet.exercise.id, name, groupId);
    setSheet(null);
    await load();
  }

  async function remove() {
    if (sheet?.mode !== 'edit') return;
    const ok = await confirm(
      `Apagar "${sheet.exercise.name}"?`,
      'O exercício sai de todos os treinos e todo o histórico de séries dele é apagado.'
    );
    if (!ok) return;
    await deleteExercise(db, sheet.exercise.id);
    setSheet(null);
    await load();
  }

  return (
    <View style={styles.section}>
      <Button variant="outline" icon="add" label="Novo exercício" onPress={() => setSheet({ mode: 'create' })} />
      {exercises.length === 0 && (
        <ThemedText themeColor="textSecondary" style={styles.detail}>
          Nenhum exercício ainda. Cadastre os exercícios para colocá-los nos treinos.
        </ThemedText>
      )}
      {groups.map((group) => (
        <View key={group.title} style={styles.group}>
          <Heading>{group.title}</Heading>
          <View>
            <Rule />
            {group.data.map((exercise) => (
              <View key={exercise.id}>
                <EditRow title={exercise.name} onPress={() => setSheet({ mode: 'edit', exercise })} />
                <Rule />
              </View>
            ))}
          </View>
        </View>
      ))}
      <ExerciseSheet
        visible={sheet !== null}
        title={sheet?.mode === 'edit' ? 'Editar exercício' : 'Novo exercício'}
        submitLabel={sheet?.mode === 'edit' ? 'Salvar' : 'Adicionar'}
        initialName={sheet?.mode === 'edit' ? sheet.exercise.name : ''}
        initialGroupId={sheet?.mode === 'edit' ? sheet.exercise.muscle_group_id : null}
        onClose={() => setSheet(null)}
        onSubmit={submit}
        onDelete={sheet?.mode === 'edit' ? remove : undefined}
      />
    </View>
  );
}

function EditRow({ title, detail, onPress }: { title: string; detail?: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.rowText}>
        <ThemedText style={styles.rowTitle}>{title}</ThemedText>
        {detail ? (
          <ThemedText themeColor="textSecondary" style={styles.detail}>
            {detail}
          </ThemedText>
        ) : null}
      </View>
      <Ionicons name="create-outline" size={24} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.six, gap: Spacing.four },
  header: { gap: Spacing.three },
  section: { gap: Spacing.three },
  group: { gap: Spacing.two, paddingTop: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 64,
    paddingVertical: Spacing.two,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: Size.body, lineHeight: 24, fontWeight: '600' },
  detail: { fontSize: Size.detail, lineHeight: 22 },
});
