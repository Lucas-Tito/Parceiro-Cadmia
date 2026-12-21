import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ExerciseSheet } from '@/components/exercise-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  Button,
  Callout,
  Heading,
  PageTitle,
  Property,
  Rule,
  tapFeedback,
  TextField,
  Toggle,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  addSet,
  deleteExercise,
  deleteSet,
  getExercise,
  listActiveTargets,
  listSets,
  updateExercise,
  updateExerciseNotes,
  type Exercise,
  type ExerciseTarget,
  type WorkoutSet,
} from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/utils/confirm';
import { formatDay, formatNumber, formatWeight, localDayKey, parseDecimal } from '@/utils/format';

type Draft = { weight: string; reps: string };

const DEFAULT_SET_COUNT = 3;

export default function ExerciseScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const exerciseId = Number(useLocalSearchParams<{ id: string }>().id);

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [targets, setTargets] = useState<ExerciseTarget[]>([]);
  const [notes, setNotes] = useState('');
  // Values typed in rows that are not done yet, by row index.
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [extraRows, setExtraRows] = useState(0);
  const [editing, setEditing] = useState(false);

  async function handleEdit(name: string, groupId: number | null) {
    await updateExercise(db, exerciseId, name, groupId);
    setEditing(false);
    setExercise(await getExercise(db, exerciseId));
  }

  const reloadSets = useCallback(async () => {
    setSets(await listSets(db, exerciseId));
  }, [db, exerciseId]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [found, history, planned] = await Promise.all([
        getExercise(db, exerciseId),
        listSets(db, exerciseId),
        listActiveTargets(db, exerciseId),
      ]);
      if (!active) return;
      setExercise(found);
      setSets(history);
      setTargets(planned);
      setNotes(found?.notes ?? '');
    })();
    return () => {
      active = false;
    };
  }, [db, exerciseId]);

  const days = useMemo(() => groupByDay(sets), [sets]);
  const todayKey = localDayKey(new Date().toISOString());
  const today = days[0]?.key === todayKey ? days[0] : null;
  const previousDays = today ? days.slice(1) : days;
  // "Anterior" is the last day before today: what you try to match or beat.
  const lastSession = previousDays[0];
  const done = today?.sets ?? [];
  const target = targets[0];

  const plannedCount = target?.target_sets ?? lastSession?.sets.length ?? DEFAULT_SET_COUNT;
  const rowCount = Math.max(plannedCount + extraRows, done.length);

  /** What a row not done yet starts with: the load already used today, else last session's set. */
  function defaultsFor(index: number): Draft {
    const previous = lastSession?.sets[index] ?? lastSession?.sets[lastSession.sets.length - 1];
    const lastToday = done[done.length - 1];
    const weight = lastToday?.weight ?? previous?.weight;
    const reps = previous?.reps ?? target?.target_reps ?? lastToday?.reps;
    return {
      weight: weight === undefined ? '' : formatNumber(weight),
      reps: reps === undefined || reps === null ? '' : String(reps),
    };
  }

  function draftFor(index: number) {
    return drafts[index] ?? defaultsFor(index);
  }

  function editDraft(index: number, change: Partial<Draft>) {
    setDrafts((current) => ({ ...current, [index]: { ...draftFor(index), ...change } }));
  }

  async function completeRow(index: number) {
    const draft = draftFor(index);
    const weight = parseDecimal(draft.weight);
    const reps = parseDecimal(draft.reps);
    if (weight === null || weight < 0 || reps === null || !Number.isInteger(reps) || reps <= 0) return;
    tapFeedback();
    await addSet(db, exerciseId, reps, weight);
    setDrafts((current) => {
      const next = { ...current };
      delete next[index];
      return next;
    });
    await reloadSets();
  }

  /** Unchecking removes the logged set but keeps its values in the next open row. */
  async function undoSet(set: WorkoutSet) {
    tapFeedback();
    await deleteSet(db, set.id);
    setDrafts((current) => ({
      ...current,
      [done.length - 1]: { weight: formatNumber(set.weight), reps: String(set.reps) },
    }));
    await reloadSets();
  }

  function addRow() {
    tapFeedback();
    setExtraRows(rowCount - plannedCount + 1);
  }

  async function handleDeleteOldSet(set: WorkoutSet) {
    const ok = await confirm(
      'Apagar série?',
      `${formatWeight(set.weight)} × ${set.reps} de ${formatDay(set.performed_at)}`
    );
    if (!ok) return;
    await deleteSet(db, set.id);
    await reloadSets();
  }

  async function handleDeleteExercise() {
    if (!exercise) return;
    const ok = await confirm(
      `Apagar "${exercise.name}"?`,
      'O exercício e todo o histórico de séries dele serão apagados.'
    );
    if (!ok) return;
    await deleteExercise(db, exercise.id);
    router.back();
  }

  if (!exercise) {
    return <ThemedView style={styles.screen} />;
  }

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <View style={styles.headerButtons}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Editar exercício"
                hitSlop={10}
                style={styles.headerButton}
                onPress={() => setEditing(true)}>
                <Ionicons name="create-outline" size={21} color={theme.textSecondary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Apagar exercício"
                hitSlop={10}
                style={styles.headerButton}
                onPress={handleDeleteExercise}>
                <Ionicons name="trash-outline" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View>
            <PageTitle>{exercise.name}</PageTitle>
            {Boolean(exercise.group_name) && (
              <Property icon="body-outline" label="Grupo">
                {exercise.group_name}
              </Property>
            )}
            {targets.map((t, index) => (
              <Property key={index} icon="calendar-outline" label="Treino">
                {describeTarget(t)}
              </Property>
            ))}
            {lastSession && (
              <Property icon="time-outline" label="Última vez">
                {formatDay(lastSession.sets[0].performed_at)}
              </Property>
            )}
          </View>

          <View>
            <View style={styles.tableHeader}>
              <Heading style={styles.colSet}>Série</Heading>
              <Heading style={styles.colPrevious}>Anterior</Heading>
              <Heading style={styles.colValue}>kg</Heading>
              <Heading style={styles.colValue}>Reps</Heading>
              <View style={styles.colCheck} />
            </View>
            <Rule />
            {Array.from({ length: rowCount }, (_, index) => {
              const set = done[index];
              const previous = lastSession?.sets[index];
              return (
                <View key={set ? `set-${set.id}` : `row-${index}`}>
                  <SetRow
                    number={index + 1}
                    previous={previous ? `${formatNumber(previous.weight)} × ${previous.reps}` : '—'}
                    set={set}
                    draft={set ? undefined : draftFor(index)}
                    onChange={(change) => editDraft(index, change)}
                    onCheck={() => (set ? undoSet(set) : completeRow(index))}
                  />
                  <Rule />
                </View>
              );
            })}
            <Button variant="quiet" icon="add" label="Adicionar série" onPress={addRow} />
          </View>

          <View style={styles.section}>
            <Heading>Anotações</Heading>
            <TextField
              value={notes}
              onChangeText={(text) => {
                setNotes(text);
                updateExerciseNotes(db, exercise.id, text);
              }}
              placeholder="Ajuste do banco, pegada, como foi a execução…"
              multiline
              style={styles.notes}
            />
          </View>

          {Boolean(exercise.technique || exercise.group_description) && (
            <Toggle title="Como fazer">
              {exercise.technique
                .split('\n')
                .filter(Boolean)
                .map((tip, index) => (
                  <View key={index} style={styles.tip}>
                    <ThemedText type="small" themeColor="textSecondary">
                      •
                    </ThemedText>
                    <ThemedText type="small" style={styles.flex}>
                      {tip}
                    </ThemedText>
                  </View>
                ))}
              {exercise.group_description ? (
                <Callout icon="bulb-outline">{exercise.group_description}</Callout>
              ) : null}
            </Toggle>
          )}

          {previousDays.length > 0 && (
            <View style={styles.section}>
              <Heading>Histórico</Heading>
              {previousDays.map((day) => (
                <View key={day.key} style={styles.historyDay}>
                  <ThemedText type="smallBold">{formatDay(day.sets[0].performed_at)}</ThemedText>
                  {day.sets.map((set, index) => (
                    <Pressable
                      key={set.id}
                      onLongPress={() => handleDeleteOldSet(set)}
                      style={styles.historyRow}>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.historyIndex}>
                        {index + 1}
                      </ThemedText>
                      <ThemedText type="small" style={styles.tabular}>
                        {formatWeight(set.weight)} × {set.reps}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              ))}
              <ThemedText type="small" themeColor="textSecondary">
                Segure uma série do histórico para apagá-la.
              </ThemedText>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      <ExerciseSheet
        visible={editing}
        title="Editar exercício"
        submitLabel="Salvar"
        initialName={exercise.name}
        initialGroupId={exercise.muscle_group_id}
        onClose={() => setEditing(false)}
        onSubmit={handleEdit}
      />
    </ThemedView>
  );
}

type SetRowProps = {
  number: number;
  previous: string;
  set?: WorkoutSet;
  draft?: Draft;
  onChange: (change: Partial<Draft>) => void;
  onCheck: () => void;
};

/** One line of the table: either a logged set (checked) or an open row to fill and check. */
function SetRow({ number, previous, set, draft, onChange, onCheck }: SetRowProps) {
  const theme = useTheme();
  const isDone = Boolean(set);
  return (
    <View style={[styles.row, isDone && { backgroundColor: theme.accentSoft }]}>
      <ThemedText style={[styles.colSet, styles.rowNumber, isDone && { color: theme.accent }]}>
        {number}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={[styles.colPrevious, styles.tabular]}>
        {previous}
      </ThemedText>
      {set ? (
        <>
          <ThemedText style={[styles.colValue, styles.cellText]}>{formatNumber(set.weight)}</ThemedText>
          <ThemedText style={[styles.colValue, styles.cellText]}>{set.reps}</ThemedText>
        </>
      ) : (
        <>
          <CellInput
            value={draft?.weight ?? ''}
            onChangeText={(weight) => onChange({ weight })}
            keyboardType="decimal-pad"
            label={`Peso da série ${number}`}
          />
          <CellInput
            value={draft?.reps ?? ''}
            onChangeText={(reps) => onChange({ reps })}
            keyboardType="number-pad"
            label={`Repetições da série ${number}`}
          />
        </>
      )}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isDone }}
        accessibilityLabel={isDone ? `Desmarcar série ${number}` : `Concluir série ${number}`}
        hitSlop={8}
        onPress={onCheck}
        style={({ pressed }) => [
          styles.colCheck,
          styles.check,
          isDone
            ? { backgroundColor: theme.accent, borderColor: theme.accent }
            : { borderColor: theme.border, backgroundColor: theme.backgroundElement },
          pressed && { opacity: 0.6 },
        ]}>
        <Ionicons name="checkmark" size={18} color={isDone ? theme.onAccent : theme.textSecondary} />
      </Pressable>
    </View>
  );
}

function CellInput({
  value,
  onChangeText,
  keyboardType,
  label,
}: {
  value: string;
  onChangeText: (text: string) => void;
  keyboardType: 'decimal-pad' | 'number-pad';
  label: string;
}) {
  const theme = useTheme();
  return (
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
      selectTextOnFocus
      placeholder="0"
      placeholderTextColor={theme.textSecondary}
      style={[
        styles.colValue,
        styles.cellInput,
        { color: theme.text, backgroundColor: theme.backgroundElement },
      ]}
    />
  );
}

/** "Treino A · 4×10 · note", leaving out whatever the plan does not define. */
function describeTarget(target: ExerciseTarget) {
  const workout = target.letter ? `Treino ${target.letter}` : target.workout_name;
  const scheme =
    target.target_sets && target.target_reps ? `${target.target_sets}×${target.target_reps}` : null;
  return [workout, scheme, target.note].filter(Boolean).join(' · ');
}

/** Sets come newest first; within a day they are shown in the order they were done. */
function groupByDay(sets: WorkoutSet[]) {
  const days: { key: string; sets: WorkoutSet[] }[] = [];
  for (const set of sets) {
    const key = localDayKey(set.performed_at);
    const current = days[days.length - 1];
    if (current?.key === key) current.sets.push(set);
    else days.push({ key, sets: [set] });
  }
  for (const day of days) day.sets.reverse();
  return days;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  headerButtons: { flexDirection: 'row', gap: Spacing.two },
  headerButton: { paddingHorizontal: Spacing.two },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  section: { gap: Spacing.two },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingBottom: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    marginHorizontal: -Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  colSet: { width: 40 },
  colPrevious: { flex: 1 },
  colValue: { width: 64, textAlign: 'center' },
  colCheck: { width: 36 },
  rowNumber: { fontWeight: '700' },
  tabular: { fontVariant: ['tabular-nums'] },
  cellText: { fontWeight: '600', fontVariant: ['tabular-nums'] },
  cellInput: {
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    paddingVertical: Spacing.two,
    borderRadius: 6,
  },
  check: {
    height: 36,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notes: { minHeight: 80, textAlignVertical: 'top' },
  tip: { flexDirection: 'row', gap: Spacing.two },
  historyDay: { gap: Spacing.one, paddingBottom: Spacing.two },
  historyRow: { flexDirection: 'row', gap: Spacing.three, paddingVertical: 2 },
  historyIndex: { width: 16, fontVariant: ['tabular-nums'] },
});
