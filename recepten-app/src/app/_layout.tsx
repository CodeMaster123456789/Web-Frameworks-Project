// src/app/_layout.tsx
// Root layout van de app, wikkelt de navigatie in de FavoritesProvider.

import { Stack } from 'expo-router';
import { FavoritesProvider } from '../context/FavoritesContext';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <FavoritesProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="recipe/[id]" options={{ presentation: 'card' }} />
      </Stack>
    </FavoritesProvider>
  );
}

