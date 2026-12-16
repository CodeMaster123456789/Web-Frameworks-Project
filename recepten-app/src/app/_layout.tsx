// src/app/_layout.tsx

import { Stack } from 'expo-router';
import { FavoritesProvider } from '../context/FavoritesContext';
import { StatusBar } from 'expo-status-bar';

// Hoofdlayout van de hele applicatie: maakt FavoritesContext beschikbaar voor alle schermen
// en configureert de Stack-navigatie tussen de tabbladen en de detail-/bewerkpagina's.
export default function RootLayout() {
  return (
    <FavoritesProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="recipe/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="edit-recipe/[id]" options={{ presentation: 'card' }} />
      </Stack>
    </FavoritesProvider>
  );
}
