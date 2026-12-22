import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DragValue } from '@/components/drag-value';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  Button,
  Callout,
  Heading,
  PageTitle,
  Rule,
  successFeedback,
  tapFeedback,
  TextField,
  Toggle,
} from '@/components/ui';
import { Size, Spacing } from '@/constants/theme';
import {
  addSet,
  deleteSet,
  getExercise,
  listActiveTargets,
  listSets,
  updateExerciseNotes,
  type Exercise,
  type ExerciseTarget,
  type WorkoutSet,
} from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/utils/confirm';
import { formatDay, formatNumber, formatWeight, localDayKey } from '@/utils/format';

type Day = { key: string; sets: WorkoutSet[] };

const DEFAULT_REPS = 10;

export default function ExerciseScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const exerciseId = Number(useLocalSearchParams<{ id: string }>().id);

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [targets, setTargets] = useState<ExerciseTarget[]>([]);
  const [notes, setNotes] = useState('');
  // The values about to be logged. They carry over from one set to the next.
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(DEFAULT_REPS);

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
      const start = startingValues(groupByDay(history), planned[0]);
      setWeight(start.weight);
      setReps(start.reps);
    })();
    return () => {
      active = false;
    };
  }, [db, exerciseId]);

  const days = useMemo(() => groupByDay(sets), [sets]);
  const todayKey = localDayKey(new Date().toISOString());
  const today = days[0]?.key === todayKey ? days[0] : null;
  const previousDays = today ? days.slice(1) : days;
  const lastSession = previousDays[0];
  const done = today?.sets ?? [];
  const target = targets[0];
  const setNumber = done.length + 1;
  // What this same set was last time: the number to match or beat.
  const previousSameSet = lastSession?.sets[done.length];

  async function logSet() {
    if (reps <= 0) return;
    successFeedback();
    await addSet(db, exerciseId, reps, weight);
    await reloadSets();
  }

  /** Removes the last set of today and puts its values back, ready to log again. */
  async function undoLast() {
    const last = done[done.length - 1];
    if (!last) return;
    tapFeedback();
    await deleteSet(db, last.id);
    setWeight(last.weight);
    setReps(last.reps);
    await reloadSets();
  }

  async function deleteOldSet(set: WorkoutSet) {
    const ok = await confirm(
      'Apagar série?',
      `${formatWeight(set.weight)} × ${set.reps} de ${formatDay(set.performed_at)}`
    );
    if (!ok) return;
    await deleteSet(db, set.id);
    await reloadSets();
  }

  if (!exercise) return <ThemedView style={styles.screen} />;

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen options={{ title: '' }} />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.titleBlock}>
            <PageTitle>{exercise.name}</PageTitle>
            {targets.map((t, index) => (
              <ThemedText key={index} themeColor="textSecondary" style={styles.detail}>
                {describeTarget(t)}
              </ThemedText>
            ))}
          </View>
          {target?.note ? <Callout>{target.note}</Callout> : null}

          <View style={styles.logger}>
            <View style={styles.setLine}>
              <ThemedText style={styles.setTitle}>
                Série {setNumber}
                {target?.target_sets ? (
                  <ThemedText themeColor="textSecondary" style={styles.setTitle}>
                    {' '}
                    de {target.target_sets}
                  </ThemedText>
                ) : null}
              </ThemedText>
              {previousSameSet && (
                <ThemedText themeColor="textSecondary" style={styles.detail}>
                  Antes: {formatNumber(previousSameSet.weight)} × {previousSameSet.reps}
                </ThemedText>
              )}
            </View>
            <DragValue
              label="Peso"
              unit="kg"
              value={weight}
              onChange={setWeight}
              step={1}
              pixelsPerStep={14}
              min={0}
              decimal
            />
            <DragValue
              label="Repetições"
              unit="reps"
              value={reps}
              onChange={setReps}
              step={1}
              pixelsPerStep={24}
              min={1}
            />
            <ThemedText themeColor="textSecondary" style={styles.hint}>
              Arraste para os lados para ajustar · segure o número para digitar
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={logSet}
              style={({ pressed }) => [
                styles.logButton,
                { backgroundColor: theme.accent },
                pressed && styles.pressed,
              ]}>
              <Ionicons name="checkmark" size={30} color={theme.onAccent} />
              <ThemedText style={[styles.logLabel, { color: theme.onAccent }]}>
                Registrar série {setNumber}
              </ThemedText>
            </Pressable>
          </View>

          {done.length > 0 && (
            <View style={styles.section}>
              <Heading>Hoje</Heading>
              {done.map((set, index) => (
                <View key={set.id} style={styles.todayRow}>
                  <ThemedText themeColor="textSecondary" style={styles.todayIndex}>
                    {index + 1}
                  </ThemedText>
                  <ThemedText style={styles.todayValue}>
                    {formatNumber(set.weight)} kg × {set.reps}
                  </ThemedText>
                </View>
              ))}
              <Button variant="quiet" icon="arrow-undo" label="Desfazer a última série" onPress={undoLast} />
            </View>
          )}

          <View>
            <Rule />
            <Toggle title="Anotações">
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
            </Toggle>
            {Boolean(exercise.technique || exercise.group_description) && (
              <>
                <Rule />
                <Toggle title="Como fazer">
                  {exercise.technique
                    .split('\n')
                    .filter(Boolean)
                    .map((tip, index) => (
                      <View key={index} style={styles.tip}>
                        <ThemedText themeColor="textSecondary" style={styles.detail}>
                          •
                        </ThemedText>
                        <ThemedText style={[styles.detail, styles.flex]}>{tip}</ThemedText>
                      </View>
                    ))}
                  {exercise.group_description ? (
                    <Callout icon="bulb-outline">{exercise.group_description}</Callout>
                  ) : null}
                </Toggle>
              </>
            )}
            <Rule />
          </View>

          <View style={styles.section}>
            <Heading>Histórico</Heading>
            {previousDays.length === 0 ? (
              <ThemedText themeColor="textSecondary" style={styles.detail}>
                Nenhum treino anterior deste exercício.
              </ThemedText>
            ) : (
              <>
                {previousDays.map((day) => (
                  <HistoryDay key={day.key} day={day} onLongPressSet={deleteOldSet} />
                ))}
                <ThemedText themeColor="textSecondary" style={styles.hint}>
                  Segure uma série do histórico para apagá-la.
                </ThemedText>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

function HistoryDay({ day, onLongPressSet }: { day: Day; onLongPressSet: (set: WorkoutSet) => void }) {
  const theme = useTheme();
  const best = Math.max(...day.sets.map((s) => s.weight));
  return (
    <View style={styles.historyDay}>
      <View style={styles.historyHeader}>
        <ThemedText style={styles.historyDate}>{formatDay(day.sets[0].performed_at)}</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.detail}>
          {formatNumber(best)} kg
        </ThemedText>
      </View>
      <View style={styles.chips}>
        {day.sets.map((set) => (
          <Pressable
            key={set.id}
            onLongPress={() => onLongPressSet(set)}
            style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.chipText}>
              {formatNumber(set.weight)} × {set.reps}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/**
 * Where the controls start: the load already used today, else the first set of the
 * last session, else the plan's reps with no weight.
 */
function startingValues(days: Day[], target?: ExerciseTarget) {
  const todayKey = localDayKey(new Date().toISOString());
  const today = days[0]?.key === todayKey ? days[0] : null;
  const lastSession = today ? days[1] : days[0];
  const reference = today?.sets[today.sets.length - 1] ?? lastSession?.sets[0];
  return {
    weight: reference?.weight ?? 0,
    reps: reference?.reps ?? target?.target_reps ?? DEFAULT_REPS,
  };
}

/** "4 × 10 · Costas e bíceps", leaving out whatever the plan does not define. */
function describeTarget(target: ExerciseTarget) {
  const scheme =
    target.target_sets && target.target_reps ? `${target.target_sets} × ${target.target_reps}` : null;
  return [scheme, target.workout_name].filter(Boolean).join(' · ');
}

/** Sets come newest first; within a day they are shown in the order they were done. */
function groupByDay(sets: WorkoutSet[]) {
  const days: Day[] = [];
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
  pressed: { opacity: 0.7 },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  titleBlock: { gap: Spacing.one },
  detail: { fontSize: Size.detail, lineHeight: 22 },
  hint: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  logger: { gap: Spacing.three },
  setLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  setTitle: { fontSize: 24, lineHeight: 32, fontWeight: '700' },
  logButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    minHeight: 76,
    borderRadius: 16,
  },
  logLabel: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  section: { gap: Spacing.two },
  todayRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
    minHeight: 40,
  },
  todayIndex: { width: 24, fontSize: Size.body, fontVariant: ['tabular-nums'] },
  todayValue: { fontSize: 22, lineHeight: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  notes: { minHeight: 96, textAlignVertical: 'top' },
  tip: { flexDirection: 'row', gap: Spacing.two },
  historyDay: { gap: Spacing.two, paddingVertical: Spacing.two },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  historyDate: { fontSize: Size.body, lineHeight: 24, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: 10 },
  chipText: { fontSize: Size.body, lineHeight: 24, fontVariant: ['tabular-nums'] },
});
