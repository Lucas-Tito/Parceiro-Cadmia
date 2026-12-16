import { SQLiteProvider } from 'expo-sqlite';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { DATABASE_NAME, migrateDbIfNeeded } from '@/db/schema';

const MAX_ATTEMPTS = 6;

/**
 * On web the database file can be held by only one page at a time. Right after a
 * reload the previous page may still hold it for a moment, so opening is retried
 * a few times before giving up (which usually means another tab has the app open).
 */
export function DatabaseProvider({ children }: { children: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState<Error | null>(null);

  // SQLiteProvider calls onError while rendering, possibly more than once per
  // failure, so the next step is scheduled once per attempt and outside render.
  const scheduledFor = useRef(-1);
  const handleError = useCallback(
    (error: Error) => {
      if (scheduledFor.current === attempt) return;
      scheduledFor.current = attempt;
      setTimeout(() => {
        if (attempt + 1 < MAX_ATTEMPTS) setAttempt(attempt + 1);
        else setFailure(error);
      }, 250 * (attempt + 1));
    },
    [attempt]
  );

  if (failure) {
    return (
      <ThemedView style={styles.failure}>
        <ThemedText type="smallBold">Não foi possível abrir os dados do app.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Se o app estiver aberto em outra aba, feche-a e recarregue esta página.
        </ThemedText>
        <ThemedText type="code">{failure.message}</ThemedText>
      </ThemedView>
    );
  }

  return (
    <SQLiteProvider
      key={attempt}
      databaseName={DATABASE_NAME}
      onInit={migrateDbIfNeeded}
      onError={handleError}>
      {children}
    </SQLiteProvider>
  );
}

const styles = StyleSheet.create({
  failure: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.two,
    justifyContent: 'center',
  },
});
