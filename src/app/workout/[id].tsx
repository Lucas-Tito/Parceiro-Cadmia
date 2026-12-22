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

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomSheet, Button, Heading, PageTitle, Rule, TextField } from '@/components/ui';
import { Size, Spacing } from '@/constants/theme';
import {
  addWorkoutEntry,
  createExercise,
  deleteWorkout,
  deleteWorkoutEntry,
  getWorkout,
  listExercises,
  listWorkoutEntries,
  reorderWorkoutEntries,
  updateWorkout,
  updateWorkoutEntry,
  type ExerciseSummary,
  type WorkoutEntry,
  type WorkoutInfo,
} from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/utils/confirm';

export default function EditWorkoutScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const workoutId = Number(useLocalSearchParams<{ id: string }>().id);

  const [workout, setWorkout] = useState<WorkoutInfo | null>(null);
  const [entries, setEntries] = useState<WorkoutEntry[]>([]);
  const [picking, setPicking] = useState(false);

  const reloadEntries = useCallback(async () => {
    setEntries(await listWorkoutEntries(db, workoutId));
  }, [db, workoutId]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [found, list] = await Promise.all([
        getWorkout(db, workoutId),
        listWorkoutEntries(db, workoutId),
      ]);
      if (!active) return;
      setWorkout(found);
      setEntries(list);
    })();
    return () => {
      active = false;
    };
  }, [db, workoutId]);

  // Every change is saved right away: on the phone, leaving the screen does not always
  // blur the field first, so saving on blur could lose the last edit.
  function editWorkout(change: Partial<WorkoutInfo>) {
    if (!workout) return;
    const next = { ...workout, ...change };
    setWorkout(next);
    updateWorkout(db, next.id, next);
  }

  function editEntry(entry: WorkoutEntry, change: Partial<WorkoutEntry>) {
    const next = { ...entry, ...change };
    setEntries((current) => current.map((e) => (e.id === entry.id ? next : e)));
    updateWorkoutEntry(db, next.id, next);
  }

  async function moveEntry(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= entries.length) return;
    const next = [...entries];
    [next[index], next[target]] = [next[target], next[index]];
    setEntries(next);
    await reorderWorkoutEntries(db, next.map((e) => e.id));
  }

  async function removeEntry(entry: WorkoutEntry) {
    const ok = await confirm(
      `Tirar "${entry.exercise_name}" do treino?`,
      'O exercício e o histórico dele continuam salvos; só sai deste treino.'
    );
    if (!ok) return;
    await deleteWorkoutEntry(db, entry.id);
    await reloadEntries();
  }

  async function addExercise(exerciseId: number) {
    setPicking(false);
    await addWorkoutEntry(db, workoutId, exerciseId);
    await reloadEntries();
  }

  async function handleDeleteWorkout() {
    if (!workout) return;
    const ok = await confirm(
      `Apagar o treino "${workout.name || 'Sem nome'}"?`,
      'Os exercícios e o histórico deles continuam salvos; só o treino sai da divisão.'
    );
    if (!ok) return;
    await deleteWorkout(db, workout.id);
    router.back();
  }

  if (!workout) return <ThemedView style={styles.screen} />;

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Apagar treino"
              hitSlop={10}
              style={styles.headerButton}
              onPress={handleDeleteWorkout}>
              <Ionicons name="trash-outline" size={24} color={theme.textSecondary} />
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <PageTitle>Editar treino</PageTitle>

          <View style={styles.fields}>
            <View style={styles.field}>
              <Heading>Nome</Heading>
              <TextField
                autoFocus={workout.name === ''}
                value={workout.name}
                onChangeText={(name) => editWorkout({ name })}
                placeholder="Ex.: Costas e bíceps"
              />
            </View>
            <View style={styles.field}>
              <Heading>Observações</Heading>
              <TextField
                value={workout.notes}
                onChangeText={(notes) => editWorkout({ notes })}
                placeholder="Lembretes que valem para o treino todo"
                multiline
                style={styles.notes}
              />
            </View>
          </View>

          <View>
            <Heading style={styles.listHeading}>Exercícios</Heading>
            <Rule />
            {entries.map((entry, index) => (
              <View key={entry.id}>
                <EntryEditor
                  entry={entry}
                  isFirst={index === 0}
                  isLast={index === entries.length - 1}
                  onChange={(change) => editEntry(entry, change)}
                  onMove={(direction) => moveEntry(index, direction)}
                  onRemove={() => removeEntry(entry)}
                />
                <Rule />
              </View>
            ))}
            <View style={styles.addButton}>
              <Button variant="outline" icon="add" label="Adicionar exercício" onPress={() => setPicking(true)} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ExercisePicker
        visible={picking}
        onClose={() => setPicking(false)}
        onPick={addExercise}
        excludeIds={entries.map((e) => e.exercise_id)}
      />
    </ThemedView>
  );
}

type EntryEditorProps = {
  entry: WorkoutEntry;
  isFirst: boolean;
  isLast: boolean;
  onChange: (change: Partial<WorkoutEntry>) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
};

function EntryEditor({ entry, isFirst, isLast, onChange, onMove, onRemove }: EntryEditorProps) {
  const theme = useTheme();
  return (
    <View style={styles.entry}>
      <View style={styles.entryHeader}>
        <ThemedText style={styles.entryName} numberOfLines={1}>
          {entry.exercise_name}
        </ThemedText>
        <IconButton icon="arrow-up" label="Subir" disabled={isFirst} onPress={() => onMove(-1)} />
        <IconButton icon="arrow-down" label="Descer" disabled={isLast} onPress={() => onMove(1)} />
        <IconButton icon="close" label="Tirar do treino" onPress={onRemove} />
      </View>
      <View style={styles.entryFields}>
        <NumberCell
          label="Séries"
          value={entry.target_sets}
          onChange={(target_sets) => onChange({ target_sets })}
        />
        <ThemedText themeColor="textSecondary" style={styles.times}>
          ×
        </ThemedText>
        <NumberCell
          label="Reps"
          value={entry.target_reps}
          onChange={(target_reps) => onChange({ target_reps })}
        />
      </View>
      <TextInput
        value={entry.note}
        onChangeText={(note) => onChange({ note })}
        placeholder="Observação (ex.: peso de cada lado)"
        placeholderTextColor={theme.textSecondary}
        style={[styles.noteInput, { color: theme.text, backgroundColor: theme.backgroundElement }]}
      />
    </View>
  );
}

function NumberCell({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.numberField}>
      <ThemedText themeColor="textSecondary" style={styles.numberLabel}>
        {label}
      </ThemedText>
      <TextInput
        accessibilityLabel={label}
        value={value === null ? '' : String(value)}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '');
          onChange(digits === '' ? null : Number(digits));
        }}
        keyboardType="number-pad"
        placeholder="–"
        placeholderTextColor={theme.textSecondary}
        selectTextOnFocus
        style={[styles.numberCell, { color: theme.text, backgroundColor: theme.backgroundElement }]}
      />
    </View>
  );
}

function IconButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, (pressed || disabled) && { opacity: disabled ? 0.25 : 0.6 }]}>
      <Ionicons name={icon} size={24} color={theme.textSecondary} />
    </Pressable>
  );
}

/** Searchable list of exercises; typing a new name offers to create it. */
function ExercisePicker({
  visible,
  onClose,
  onPick,
  excludeIds,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (exerciseId: number) => void;
  excludeIds: number[];
}) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [all, setAll] = useState<ExerciseSummary[]>([]);
  const [search, setSearch] = useState('');

  const [lastVisible, setLastVisible] = useState(visible);
  if (visible !== lastVisible) {
    setLastVisible(visible);
    if (visible) setSearch('');
  }

  useEffect(() => {
    if (!visible) return;
    let active = true;
    listExercises(db).then((found) => {
      if (active) setAll(found);
    });
    return () => {
      active = false;
    };
  }, [db, visible]);

  const query = normalize(search.trim());
  const matches = useMemo(
    () =>
      all.filter(
        (e) => !excludeIds.includes(e.id) && (query === '' || normalize(e.name).includes(query))
      ),
    [all, excludeIds, query]
  );
  const exactExists = all.some((e) => normalize(e.name) === query);

  async function createAndPick() {
    const id = await createExercise(db, search);
    onPick(id);
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Adicionar exercício">
      <TextField
        autoFocus
        value={search}
        onChangeText={setSearch}
        placeholder="Buscar ou criar exercício"
      />
      <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
        {query !== '' && !exactExists && (
          <Pressable
            onPress={createAndPick}
            style={({ pressed }) => [styles.pickerRow, pressed && { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="add" size={24} color={theme.accent} />
            <ThemedText style={[styles.pickerName, { color: theme.accent }]}>
              Criar “{search.trim()}”
            </ThemedText>
          </Pressable>
        )}
        {matches.map((exercise) => (
          <Pressable
            key={exercise.id}
            onPress={() => onPick(exercise.id)}
            style={({ pressed }) => [styles.pickerRow, pressed && { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={[styles.flex, styles.pickerName]} numberOfLines={1}>
              {exercise.name}
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.pickerGroup}>
              {exercise.group_name ?? ''}
            </ThemedText>
          </Pressable>
        ))}
      </ScrollView>
    </BottomSheet>
  );
}

/** Lowercase without accents, so "triceps" finds "Tríceps". */
function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  headerButton: { padding: Spacing.two },
  content: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.six, gap: Spacing.four },
  fields: { gap: Spacing.three },
  field: { gap: Spacing.two },
  notes: { minHeight: 80, textAlignVertical: 'top' },
  listHeading: { paddingBottom: Spacing.two },
  addButton: { paddingTop: Spacing.three },
  entry: { paddingVertical: Spacing.three, gap: Spacing.three },
  entryHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  entryName: { flex: 1, fontSize: Size.body, lineHeight: 24, fontWeight: '700' },
  entryFields: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  times: { fontSize: Size.body, lineHeight: Size.touch },
  numberField: { gap: Spacing.one },
  numberLabel: { fontSize: 14, lineHeight: 18 },
  numberCell: {
    width: 88,
    height: Size.touch,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    borderRadius: 10,
    fontVariant: ['tabular-nums'],
  },
  noteInput: {
    fontSize: Size.detail,
    minHeight: 48,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 10,
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerList: { maxHeight: 400 },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: Size.touch,
    paddingHorizontal: Spacing.one,
    borderRadius: 8,
  },
  pickerName: { fontSize: Size.body, lineHeight: 24 },
  pickerGroup: { fontSize: 14, lineHeight: 20 },
});
