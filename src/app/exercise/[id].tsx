import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, TextField } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import {
  addSet,
  deleteExercise,
  deleteSet,
  getExercise,
  listSets,
  updateExerciseNotes,
  type Exercise,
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
  const [notes, setNotes] = useState('');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');

  const load = useCallback(async () => {
    setSets(await listSets(db, exerciseId));
  }, [db, exerciseId]);

  // First load also fills the form with the last set, the usual starting point.
  useEffect(() => {
    let active = true;
    (async () => {
      const [found, history] = await Promise.all([
        getExercise(db, exerciseId),
        listSets(db, exerciseId),
      ]);
      if (!active) return;
      setExercise(found);
      setSets(history);
      setNotes(found?.notes ?? '');
      const last = history[0];
      if (last) {
        setReps(String(last.reps));
        setWeight(String(last.weight).replace('.', ','));
      }
    })();
    return () => {
      active = false;
    };
  }, [db, exerciseId]);

  const lastSet = sets[0];
  const parsedReps = parseDecimal(reps);
  const parsedWeight = parseDecimal(weight);
  const canSave =
    parsedReps !== null && Number.isInteger(parsedReps) && parsedReps > 0 &&
    parsedWeight !== null && parsedWeight >= 0;

  const days = useMemo(() => groupByDay(sets), [sets]);

  async function handleAddSet() {
    if (!canSave) return;
    await addSet(db, exerciseId, parsedReps!, parsedWeight!);
    await load();
  }

  async function handleDeleteSet(set: WorkoutSet) {
    const ok = await confirm(
      'Apagar série?',
      `${formatWeight(set.weight)} × ${set.reps} de ${formatDay(set.performed_at)}`
    );
    if (!ok) return;
    await deleteSet(db, set.id);
    await load();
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
      <Stack.Screen options={{ title: exercise.name }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="small" themeColor="textSecondary">
            Última série
          </ThemedText>
          {lastSet ? (
            <>
              <ThemedText type="subtitle">
                {formatWeight(lastSet.weight)} × {lastSet.reps}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatDay(lastSet.performed_at)}
              </ThemedText>
            </>
          ) : (
            <ThemedText>Nenhuma série ainda.</ThemedText>
          )}
        </ThemedView>

        <View style={styles.section}>
          <ThemedText type="smallBold">Registrar série</ThemedText>
          <View style={styles.formRow}>
            <View style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                Peso (kg)
              </ThemedText>
              <TextField
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
                placeholder="0"
                selectTextOnFocus
              />
            </View>
            <View style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                Repetições
              </ThemedText>
              <TextField
                value={reps}
                onChangeText={setReps}
                keyboardType="number-pad"
                placeholder="0"
                selectTextOnFocus
              />
            </View>
          </View>
          <Button label="Registrar" onPress={handleAddSet} disabled={!canSave} />
        </View>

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

        <View style={styles.section}>
          <ThemedText type="smallBold">Histórico</ThemedText>
          {days.length === 0 && (
            <ThemedText type="small" themeColor="textSecondary">
              As séries registradas aparecem aqui.
            </ThemedText>
          )}
          {days.map((day) => (
            <ThemedView key={day.key} type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold">{formatDay(day.sets[0].performed_at)}</ThemedText>
              {day.sets.map((set) => (
                <View key={set.id} style={styles.setRow}>
                  <ThemedText>
                    {formatWeight(set.weight)} × {set.reps}
                  </ThemedText>
                  <Pressable
                    accessibilityLabel="Apagar série"
                    hitSlop={8}
                    onPress={() => handleDeleteSet(set)}>
                    <ThemedText type="small" style={{ color: theme.danger }}>
                      Apagar
                    </ThemedText>
                  </Pressable>
                </View>
              ))}
            </ThemedView>
          ))}
        </View>

        <Button label="Apagar exercício" variant="ghost" onPress={handleDeleteExercise} />
      </ScrollView>
    </ThemedView>
  );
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
  content: {
    padding: Spacing.three,
    gap: Spacing.four,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.one,
  },
  section: { gap: Spacing.two },
  formRow: { flexDirection: 'row', gap: Spacing.two },
  field: { flex: 1, gap: Spacing.one },
  notes: { minHeight: 80, textAlignVertical: 'top' },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
