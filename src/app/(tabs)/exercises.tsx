import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomSheet, Button, Heading, PageTitle, Rule, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { createExercise, listExercises, type ExerciseSummary } from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, formatNumber } from '@/utils/format';

export default function ExercisesScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');

  // The query already orders by muscle group, so consecutive rows form each section.
  const sections = useMemo(() => {
    const result: { title: string; data: ExerciseSummary[] }[] = [];
    for (const exercise of exercises) {
      const title = exercise.group_name ?? 'Outros';
      const last = result[result.length - 1];
      if (last?.title === title) last.data.push(exercise);
      else result.push({ title, data: [exercise] });
    }
    return result;
  }, [exercises]);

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
      <SectionList
        contentContainerStyle={styles.content}
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <PageTitle top>Exercícios</PageTitle>
            <Button
              variant="quiet"
              icon="add"
              label="Novo exercício"
              onPress={() => setAdding(true)}
            />
          </View>
        }
        ListEmptyComponent={
          <ThemedText type="small" themeColor="textSecondary">
            Nenhum exercício ainda. Cadastre os exercícios do seu treino para registrar peso e
            repetições.
          </ThemedText>
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Heading>{section.title}</Heading>
          </View>
        )}
        renderItem={({ item }) => <ExerciseRow item={item} />}
        ItemSeparatorComponent={Rule}
      />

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
        <Button label="Adicionar" onPress={handleAdd} disabled={!newName.trim()} />
      </BottomSheet>
    </ThemedView>
  );
}

function ExerciseRow({ item }: { item: ExerciseSummary }) {
  const theme = useTheme();
  const hasSet = item.last_weight !== null && item.last_performed_at !== null;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.id } })}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.rowBody}>
        <ThemedText style={styles.rowTitle} numberOfLines={1}>
          {item.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {hasSet ? formatDay(item.last_performed_at!) : 'Nenhuma série ainda'}
        </ThemedText>
      </View>
      {hasSet && (
        <ThemedText type="small" style={styles.tabular}>
          {formatNumber(item.last_weight!)} kg × {item.last_reps}
        </ThemedText>
      )}
      <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.six, flexGrow: 1 },
  header: { paddingBottom: Spacing.two },
  sectionHeader: { paddingTop: Spacing.four, paddingBottom: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two + 2,
    marginHorizontal: -Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, lineHeight: 22 },
  tabular: { fontVariant: ['tabular-nums'] },
});
