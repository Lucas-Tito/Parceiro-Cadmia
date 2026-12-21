import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, useColorScheme, View } from 'react-native';

import { Colors, MaxContentWidth } from '@/constants/theme';
import { DatabaseProvider } from '@/db/database-provider';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme === 'dark' ? 'dark' : 'light'];
  const navTheme = colorScheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider
      value={{
        ...navTheme,
        colors: {
          ...navTheme.colors,
          primary: colors.accent,
          background: colors.background,
          card: colors.background,
          border: colors.border,
          text: colors.text,
        },
      }}>
      <PhoneFrame backdrop={colors.backgroundElement} border={colors.border}>
        <DatabaseProvider>
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerTintColor: colors.text,
              headerStyle: { backgroundColor: colors.background },
              contentStyle: { backgroundColor: colors.background },
            }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Início' }} />
            <Stack.Screen name="exercise/[id]" options={{ title: '' }} />
            <Stack.Screen name="workout/[id]" options={{ title: '' }} />
          </Stack>
        </DatabaseProvider>
      </PhoneFrame>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

/** On a wide browser window, show the app in a phone-sized column instead of full width. */
function PhoneFrame({
  children,
  backdrop,
  border,
}: {
  children: React.ReactNode;
  backdrop: string;
  border: string;
}) {
  if (Platform.OS !== 'web') return <>{children}</>;
  return (
    <View style={[styles.webBackdrop, { backgroundColor: backdrop }]}>
      <View style={[styles.webPhone, { borderColor: border }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  webBackdrop: { flex: 1, alignItems: 'center' },
  webPhone: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
