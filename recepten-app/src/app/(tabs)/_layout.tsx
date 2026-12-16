// src/app/(tabs)/_layout.tsx

import { Tabs } from 'expo-router';
import { Colors } from '../../constants/theme';
import { Platform, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Configureert de onderste tabbalk met de drie hoofdschermen: Home, Favorieten en Nieuw.
export default function TabLayout() {
  // Leest de veilige schermranden uit zodat de tabbalk op Android niet over de systeemknoppen valt.
  const insets = useSafeAreaInsets();
  const bottomMargin = Platform.OS === 'android' ? Math.max(insets.bottom, 24) : 0;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: Colors.primary },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: 'bold', fontSize: 20 },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: {
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
          marginBottom: bottomMargin,
        },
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
