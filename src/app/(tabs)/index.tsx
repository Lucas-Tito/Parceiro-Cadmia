import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomSheet, Button, Card, Fab, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { createExercise, listExercises, type ExerciseSummary } from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, formatWeight } from '@/utils/format';

export default function ExercisesScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');

  const load = useCallback(async () => {
    setExercises(await listExercises(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function closeSheet() {
    setAdding(false);
    setNewName('');
  }

  async function handleAdd() {
    if (!newName.trim()) return;
    const id = await createExercise(db, newName);
    closeSheet();
    await load();
    router.push({ pathname: '/exercise/[id]', params: { id } });
  }

  return (
    <ThemedView style={styles.screen}>
      <FlatList
        contentContainerStyle={styles.content}
        data={exercises}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={<EmptyState onAdd={() => setAdding(true)} />}
        renderItem={({ item }) => <ExerciseCard item={item} />}
      />
      {exercises.length > 0 && <Fab label="Novo exercício" onPress={() => setAdding(true)} />}

      <BottomSheet visible={adding} onClose={closeSheet} title="Novo exercício">
        <TextField
          style={{ backgroundColor: theme.background }}
          autoFocus
          placeholder="Ex.: Supino reto, Agachamento livre"
          value={newName}
          onChangeText={setNewName}
          onSubmitEditing={handleAdd}
          returnKeyType="done"
        />
        <Button label="Adicionar" size="large" onPress={handleAdd} disabled={!newName.trim()} />
      </BottomSheet>
    </ThemedView>
  );
}

function ExerciseCard({ item }: { item: ExerciseSummary }) {
  const theme = useTheme();
  const hasSet = item.last_weight !== null && item.last_performed_at !== null;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.id } })}
      style={({ pressed }) => pressed && { opacity: 0.7, transform: [{ scale: 0.99 }] }}>
      <Card style={styles.card}>
        <View style={[styles.cardIcon, { backgroundColor: theme.accentSoft }]}>
          <Ionicons name="barbell" size={22} color={theme.accent} />
        </View>
        <View style={styles.cardBody}>
          <ThemedText type="default" style={styles.cardTitle} numberOfLines={1}>
            {item.name}
          </ThemedText>
          {hasSet ? (
            <ThemedText type="small" themeColor="textSecondary">
              {formatDay(item.last_performed_at!)}
            </ThemedText>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              Nenhuma série ainda
            </ThemedText>
          )}
        </View>
        {hasSet && (
          <View style={styles.cardLast}>
            <ThemedText style={styles.cardWeight}>{formatWeight(item.last_weight!)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {item.last_reps} reps
            </ThemedText>
          </View>
        )}
        <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
      </Card>
    </Pressable>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  const theme = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: theme.accentSoft }]}>
        <Ionicons name="barbell" size={40} color={theme.accent} />
      </View>
      <ThemedText type="default" style={styles.cardTitle}>
        Nenhum exercício ainda
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
        Cadastre os exercícios do seu treino para registrar peso e repetições.
      </ThemedText>
      <Button label="Adicionar exercício" icon="add" onPress={onAdd} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.two, paddingBottom: 120, flexGrow: 1 },
  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, gap: Spacing.half },
  cardTitle: { fontWeight: '700' },
  cardLast: { alignItems: 'flex-end' },
  cardWeight: { fontWeight: '700', fontSize: 17 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  emptyIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { textAlign: 'center' },
});
