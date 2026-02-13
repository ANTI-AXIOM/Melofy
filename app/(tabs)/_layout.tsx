import { TabBar } from '@/components/ui/TabBar';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Tabs } from 'expo-router';
import React from 'react';

/**
 * Tabs Layout
 * 
 * Defines the main navigation structure of the app (Bottom Tabs).
 * 
 * - Uses `expo-router/Tabs`.
 * - Renders our custom `TabBar` component instead of the default native tab bar.
 */
export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      tabBar={props => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Metronome',
        }}
      />
      <Tabs.Screen
        name="tuner"
        options={{
          title: 'Tuner',
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: 'Library',
        }}
      />
      <Tabs.Screen
        name="timer"
        options={{
          title: 'Timer',
        }}
      />
    </Tabs>
  );
}
