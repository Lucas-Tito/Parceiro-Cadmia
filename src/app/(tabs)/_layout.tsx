import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/tabs';
import { Platform, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        // Each tab draws its own large page title, Notion style.
        headerShown: false,
        tabBarActiveTintColor: theme.text,
        tabBarInactiveTintColor: theme.textSecondary,
        // On web there is no safe-area inset, so the bar gets its own bottom padding.
        tabBarStyle: [
          {
            backgroundColor: theme.background,
            borderTopColor: theme.border,
            borderTopWidth: StyleSheet.hairlineWidth,
            elevation: 0,
          },
          Platform.OS === 'web' && { height: 72, paddingBottom: 10, paddingTop: 8 },
        ],
        tabBarIconStyle: { transform: [{ scale: 1.15 }] },
        tabBarLabelStyle: { fontSize: 13, fontWeight: '700' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Treinos',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'barbell' : 'barbell-outline'} color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="edit"
        options={{
          title: 'Editar',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'create' : 'create-outline'} color={color as string} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
