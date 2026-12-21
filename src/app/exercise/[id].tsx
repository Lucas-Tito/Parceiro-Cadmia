import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, Card, Stepper, tapFeedback, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  addSet,
  deleteExercise,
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
import { formatDay, formatWeight, localDayKey, parseDecimal } from '@/utils/format';

export default function ExerciseScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const exerciseId = Number(useLocalSearchParams<{ id: string }>().id);

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [targets, setTargets] = useState<ExerciseTarget[]>([]);
  const [notes, setNotes] = useState('');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');

  const reloadSets = useCallback(async () => {
    setSets(await listSets(db, exerciseId));
  }, [db, exerciseId]);

  // First load also fills the form with the last set, the usual starting point.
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
      const last = history[0];
      if (last) {
        setReps(String(last.reps));
        setWeight(String(last.weight).replace('.', ','));
      } else if (planned[0]?.target_reps) {
        setReps(String(planned[0].target_reps));
      }
    })();
    return () => {
      active = false;
    };
  }, [db, exerciseId]);

  const parsedReps = parseDecimal(reps);
  const parsedWeight = parseDecimal(weight);
  const canSave =
    parsedReps !== null &&
    Number.isInteger(parsedReps) &&
    parsedReps > 0 &&
    parsedWeight !== null &&
    parsedWeight >= 0;

  const days = useMemo(() => groupByDay(sets), [sets]);
  const todayKey = localDayKey(new Date().toISOString());
  const today = days[0]?.key === todayKey ? days[0] : null;
  const previousDays = today ? days.slice(1) : days;
  // "Last time" means the last day before today: that is what you try to match or beat.
  const lastSession = previousDays[0];
  const bestSet = lastSession?.sets.reduce((best, s) =>
    s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps) ? s : best
  );

  async function handleAddSet() {
    if (!canSave) return;
    tapFeedback();
    await addSet(db, exerciseId, parsedReps!, parsedWeight!);
    await reloadSets();
  }

  async function handleDeleteSet(set: WorkoutSet) {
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
          title: exercise.name,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Apagar exercício"
              hitSlop={10}
              style={styles.headerButton}
              onPress={handleDeleteExercise}>
              <Ionicons name="trash-outline" size={22} color={theme.danger} />
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {(exercise.group_name || targets.length > 0) && (
            <View style={styles.tags}>
              {exercise.group_name && <Tag icon="body-outline" label={exercise.group_name} />}
              {targets.map((target, index) => (
                <Tag key={index} icon="calendar-outline" label={describeTarget(target)} />
              ))}
            </View>
          )}
          <Card highlight style={styles.hero}>
            <ThemedText type="small" style={{ color: theme.accent }}>
              {lastSession ? `Última vez · ${formatDay(lastSession.sets[0].performed_at)}` : 'Primeira vez'}
            </ThemedText>
            {bestSet ? (
              <>
                <ThemedText style={styles.heroValue}>
                  {formatWeight(bestSet.weight)} × {bestSet.reps}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {lastSession!.sets.map((s) => `${formatWeight(s.weight)}×${s.reps}`).join('  ·  ')}
                </ThemedText>
              </>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                {today
                  ? 'No próximo treino, o que você fizer hoje aparece aqui para servir de meta.'
                  : 'Registre a primeira série abaixo. No próximo treino, o peso e as repetições aparecem aqui.'}
              </ThemedText>
            )}
          </Card>

          <View style={styles.section}>
            <View style={styles.steppers}>
              <Stepper
                label="Peso"
                unit="kg"
                value={weight}
                onChangeText={setWeight}
                step={2.5}
                keyboardType="decimal-pad"
              />
              <Stepper
                label="Repetições"
                value={reps}
                onChangeText={setReps}
                step={1}
                min={1}
                keyboardType="number-pad"
              />
            </View>
            <Button
              label="Registrar série"
              icon="checkmark"
              size="large"
              onPress={handleAddSet}
              disabled={!canSave}
            />
          </View>

          {today && (
            <View style={styles.section}>
              <ThemedText type="smallBold">Hoje</ThemedText>
              <Card>
                {today.sets.map((set, index) => (
                  <SetRow
                    key={set.id}
                    set={set}
                    number={index + 1}
                    onDelete={() => handleDeleteSet(set)}
                  />
                ))}
              </Card>
            </View>
          )}

          <View style={styles.section}>
            <ThemedText type="smallBold">Anotações</ThemedText>
            <TextField
              value={notes}
              onChangeText={setNotes}
              onBlur={() => updateExerciseNotes(db, exercise.id, notes)}
              placeholder="Ajuste do banco, pegada, como foi a execução…"
              multiline
              style={styles.notes}
            />
          </View>

          {(exercise.technique || exercise.group_description) && (
            <View style={styles.section}>
              <ThemedText type="smallBold">Como fazer</ThemedText>
              <Card style={styles.howTo}>
                {exercise.technique
                  .split('\n')
                  .filter(Boolean)
                  .map((tip, index) => (
                    <View key={index} style={styles.tip}>
                      <ThemedText style={{ color: theme.accent }}>•</ThemedText>
                      <ThemedText type="small" style={styles.tipText}>
                        {tip}
                      </ThemedText>
                    </View>
                  ))}
                {exercise.group_description ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {exercise.group_description}
                  </ThemedText>
                ) : null}
              </Card>
            </View>
          )}

          {previousDays.length > 0 && (
            <View style={styles.section}>
              <ThemedText type="smallBold">Histórico</ThemedText>
              {previousDays.map((day) => (
                <Card key={day.key}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {formatDay(day.sets[0].performed_at)}
                  </ThemedText>
                  {day.sets.map((set, index) => (
                    <SetRow
                      key={set.id}
                      set={set}
                      number={index + 1}
                      onDelete={() => handleDeleteSet(set)}
                    />
                  ))}
                </Card>
              ))}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

function SetRow({ set, number, onDelete }: { set: WorkoutSet; number: number; onDelete: () => void }) {
  const theme = useTheme();
  return (
    <View style={styles.setRow}>
      <View style={[styles.setNumber, { backgroundColor: theme.background }]}>
        <ThemedText type="small" themeColor="textSecondary">
          {number}
        </ThemedText>
      </View>
      <ThemedText style={styles.setText}>
        {formatWeight(set.weight)} × {set.reps}
      </ThemedText>
      <Pressable accessibilityRole="button" accessibilityLabel="Apagar série" hitSlop={8} onPress={onDelete}>
        <Ionicons name="close-circle-outline" size={20} color={theme.textSecondary} />
      </Pressable>
    </View>
  );
}

function Tag({ icon, label }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
      <Ionicons name={icon} size={14} color={theme.textSecondary} />
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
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
  headerButton: { paddingHorizontal: Spacing.two },
  content: { padding: Spacing.three, gap: Spacing.four, paddingBottom: Spacing.six },
  hero: { padding: Spacing.four, gap: Spacing.two },
  heroValue: { fontSize: 34, lineHeight: 40, fontWeight: '800' },
  section: { gap: Spacing.two },
  steppers: { flexDirection: 'row', gap: Spacing.two },
  notes: { minHeight: 90, textAlignVertical: 'top' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
  },
  howTo: { gap: Spacing.two },
  tip: { flexDirection: 'row', gap: Spacing.two },
  tipText: { flex: 1 },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.one,
  },
  setNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setText: { flex: 1, fontWeight: '600' },
});
