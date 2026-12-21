import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Heading, PageTitle, Rule } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { listRecentSets, type RecentSet } from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, formatNumber, localDayKey } from '@/utils/format';

type ExerciseOfDay = { exerciseId: number; name: string; sets: RecentSet[] };
type Day = { key: string; title: string; data: ExerciseOfDay[] };

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const [sets, setSets] = useState<RecentSet[]>([]);

  useFocusEffect(
    useCallback(() => {
      listRecentSets(db).then(setSets);
    }, [db])
  );

  const days = useMemo(() => groupByDayAndExercise(sets), [sets]);

  return (
    <ThemedView style={styles.screen}>
      <SectionList
        sections={days}
        contentContainerStyle={styles.content}
        keyExtractor={(item) => String(item.exerciseId)}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={<PageTitle top>Histórico</PageTitle>}
        renderSectionHeader={({ section }) => (
          <View style={styles.dayHeader}>
            <Heading>{section.title}</Heading>
          </View>
        )}
        renderItem={({ item }) => <ExerciseOfDayRow item={item} />}
        ItemSeparatorComponent={Rule}
        ListEmptyComponent={
          <ThemedText type="small" themeColor="textSecondary">
            As séries que você registrar aparecem aqui, separadas por dia.
          </ThemedText>
        }
      />
    </ThemedView>
  );
}

function ExerciseOfDayRow({ item }: { item: ExerciseOfDay }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.exerciseId } })}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.rowHeader}>
        <ThemedText style={styles.rowTitle} numberOfLines={1}>
          {item.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {item.sets.length} {item.sets.length === 1 ? 'série' : 'séries'}
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.tabular}>
        {item.sets.map((set) => `${formatNumber(set.weight)} kg × ${set.reps}`).join('   ·   ')}
      </ThemedText>
    </Pressable>
  );
}

/** Sets come newest first; inside each exercise they are shown in the order they were done. */
function groupByDayAndExercise(sets: RecentSet[]): Day[] {
  const days: Day[] = [];
  for (const set of sets) {
    const key = localDayKey(set.performed_at);
    let day = days[days.length - 1];
    if (day?.key !== key) {
      day = { key, title: formatDay(set.performed_at), data: [] };
      days.push(day);
    }
    let exercise = day.data.find((e) => e.exerciseId === set.exercise_id);
    if (!exercise) {
      exercise = { exerciseId: set.exercise_id, name: set.exercise_name, sets: [] };
      day.data.push(exercise);
    }
    exercise.sets.unshift(set);
  }
  return days;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.six, flexGrow: 1 },
  dayHeader: { paddingTop: Spacing.four, paddingBottom: Spacing.two },
  row: {
    gap: 2,
    paddingVertical: Spacing.two + 2,
    marginHorizontal: -Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  rowTitle: { flex: 1, fontSize: 15, lineHeight: 22 },
  tabular: { fontVariant: ['tabular-nums'] },
});
