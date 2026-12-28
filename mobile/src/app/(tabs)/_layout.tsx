import { Tabs } from 'expo-router';
import { BookOpen, CheckCircle2, ListChecks } from 'lucide-react-native';

import { theme } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.forestGreen,
        tabBarInactiveTintColor: theme.colors.inkSecondary,
        tabBarStyle: {
          backgroundColor: theme.colors.surfaceCard,
          borderTopColor: theme.colors.hairline,
          borderTopWidth: 1,
          height: 62,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontFamily: theme.fonts.sansBold,
          fontSize: 12,
          lineHeight: 16,
          letterSpacing: 0.2,
        },
      }}
    >
      <Tabs.Screen
        name="memory"
        options={{
          title: 'Memory',
          tabBarIcon: ({ color, size }) => (
            <BookOpen size={size ?? 20} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Habits',
          tabBarIcon: ({ color, size }) => (
            <CheckCircle2 size={size ?? 20} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="lessons"
        options={{
          title: 'Lessons',
          tabBarIcon: ({ color, size }) => (
            <ListChecks size={size ?? 20} color={color} strokeWidth={1.75} />
          ),
        }}
      />
    </Tabs>
  );
}
