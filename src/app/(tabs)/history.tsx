import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { listRecentSets, type RecentSet } from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, formatWeight, localDayKey } from '@/utils/format';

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
        renderSectionHeader={({ section }) => (
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.dayTitle}>
            {section.title.toUpperCase()}
          </ThemedText>
        )}
        renderItem={({ item }) => <ExerciseOfDayCard item={item} />}
        ListEmptyComponent={<EmptyHistory />}
      />
    </ThemedView>
  );
}

function ExerciseOfDayCard({ item }: { item: ExerciseOfDay }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.exerciseId } })}
      style={({ pressed }) => pressed && { opacity: 0.7 }}>
      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <ThemedText style={styles.cardTitle} numberOfLines={1}>
            {item.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {item.sets.length} {item.sets.length === 1 ? 'série' : 'séries'}
          </ThemedText>
        </View>
        <View style={styles.chips}>
          {item.sets.map((set) => (
            <View key={set.id} style={[styles.chip, { backgroundColor: theme.background }]}>
              <ThemedText type="small">
                {formatWeight(set.weight)} × {set.reps}
              </ThemedText>
            </View>
          ))}
        </View>
      </Card>
    </Pressable>
  );
}

function EmptyHistory() {
  const theme = useTheme();
  return (
    <View style={styles.empty}>
      <Ionicons name="time-outline" size={44} color={theme.textSecondary} />
      <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
        As séries que você registrar aparecem aqui, separadas por dia.
      </ThemedText>
    </View>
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
  content: { padding: Spacing.three, gap: Spacing.two, paddingBottom: Spacing.six, flexGrow: 1 },
  dayTitle: { marginTop: Spacing.three, letterSpacing: 0.5 },
  card: { gap: Spacing.two },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontWeight: '700', flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.two + Spacing.one, borderRadius: 10 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  emptyText: { textAlign: 'center', paddingHorizontal: Spacing.five },
});
