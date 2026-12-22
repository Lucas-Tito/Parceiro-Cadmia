import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BottomSheet, Button, Heading, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { listMuscleGroups, type MuscleGroup } from '@/db/queries';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  visible: boolean;
  title: string;
  submitLabel: string;
  initialName?: string;
  initialGroupId?: number | null;
  onClose: () => void;
  onSubmit: (name: string, groupId: number | null) => void;
  /** When given, the sheet also offers to delete the exercise. */
  onDelete?: () => void;
};

/** Name and muscle group of an exercise, used both to create and to edit one. */
export function ExerciseSheet({
  visible,
  title,
  submitLabel,
  initialName = '',
  initialGroupId = null,
  onClose,
  onSubmit,
  onDelete,
}: Props) {
  const db = useSQLiteContext();
  const [groups, setGroups] = useState<MuscleGroup[]>([]);
  const [name, setName] = useState(initialName);
  const [groupId, setGroupId] = useState<number | null>(initialGroupId);

  useEffect(() => {
    let active = true;
    listMuscleGroups(db).then((found) => {
      if (active) setGroups(found);
    });
    return () => {
      active = false;
    };
  }, [db]);

  // Each time the sheet opens it starts from the exercise's current values.
  const [lastVisible, setLastVisible] = useState(visible);
  if (visible !== lastVisible) {
    setLastVisible(visible);
    if (visible) {
      setName(initialName);
      setGroupId(initialGroupId);
    }
  }

  function submit() {
    if (!name.trim()) return;
    onSubmit(name, groupId);
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <TextField
        autoFocus
        placeholder="Ex.: Barra fixa, Supino reto"
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        returnKeyType="done"
      />
      {groups.length > 0 && (
        <View style={styles.groups}>
          <Heading>Grupo muscular</Heading>
          <View style={styles.chips}>
            {groups.map((group) => (
              <Chip
                key={group.id}
                label={group.name}
                selected={group.id === groupId}
                onPress={() => setGroupId(group.id === groupId ? null : group.id)}
              />
            ))}
          </View>
        </View>
      )}
      <Button label={submitLabel} onPress={submit} disabled={!name.trim()} />
      {onDelete && (
        <Button variant="quiet" icon="trash-outline" label="Apagar exercício" onPress={onDelete} />
      )}
    </BottomSheet>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: theme.text, borderColor: theme.text }
          : { borderColor: theme.border },
      ]}>
      <ThemedText type="small" style={{ color: selected ? theme.background : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  groups: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
});
