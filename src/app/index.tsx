import { Link, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, TextField } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { createExercise, listExercises, type ExerciseSummary } from '@/db/queries';
import { formatDay, formatWeight } from '@/utils/format';

export default function ExercisesScreen() {
  const db = useSQLiteContext();
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [newName, setNewName] = useState('');

  const load = useCallback(async () => {
    setExercises(await listExercises(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleAdd() {
    if (!newName.trim()) return;
    await createExercise(db, newName);
    setNewName('');
    await load();
  }

  return (
    <ThemedView style={styles.screen}>
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.content}
        data={exercises}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.addRow}>
            <TextField
              style={styles.addInput}
              placeholder="Novo exercício (ex.: Supino reto)"
              value={newName}
              onChangeText={setNewName}
              onSubmitEditing={handleAdd}
              returnKeyType="done"
            />
            <Button label="Adicionar" onPress={handleAdd} disabled={!newName.trim()} />
          </View>
        }
        ListEmptyComponent={
          <ThemedText themeColor="textSecondary" style={styles.empty}>
            Nenhum exercício ainda. Adicione o primeiro acima.
          </ThemedText>
        }
        renderItem={({ item }) => <ExerciseRow item={item} />}
      />
    </ThemedView>
  );
}

function ExerciseRow({ item }: { item: ExerciseSummary }) {
  return (
    <Link href={{ pathname: '/exercise/[id]', params: { id: item.id } }} asChild>
      <Pressable style={({ pressed }) => pressed && { opacity: 0.7 }}>
        <ThemedView type="backgroundElement" style={styles.row}>
          <ThemedText type="default">{item.name}</ThemedText>
          {item.last_weight !== null && item.last_performed_at ? (
            <ThemedText type="small" themeColor="textSecondary">
              Último: {formatWeight(item.last_weight)} × {item.last_reps} ·{' '}
              {formatDay(item.last_performed_at)}
            </ThemedText>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              Sem séries registradas
            </ThemedText>
          )}
        </ThemedView>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { flex: 1 },
  content: {
    padding: Spacing.three,
    gap: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  addRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  addInput: { flex: 1 },
  row: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.half,
  },
  empty: { textAlign: 'center', marginTop: Spacing.five },
});
