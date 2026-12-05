// src/app/(tabs)/_layout.tsx
// Onderste tabbladen navigatie (Home, Favorieten, Nieuw).

import { Tabs } from 'expo-router';
import { Colors } from '../../constants/theme';
import { Text } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: Colors.primary },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: 'bold', fontSize: 20 },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 6 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: 'KookMaatje',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>🏠</Text>,
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: 'Favorieten',
          headerTitle: 'Mijn favorieten',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>♥</Text>,
        }}
      />
      <Tabs.Screen
        name="new"
        options={{
          title: 'Nieuw',
          headerTitle: 'Nieuw recept',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>➕</Text>,
        }}
      />
    </Tabs>
  );
}