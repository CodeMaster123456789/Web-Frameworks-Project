// src/app/(tabs)/favorites.tsx

import React, { useState, useCallback } from 'react';
import { StyleSheet, View, FlatList, ActivityIndicator } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { getRecipes } from '../../services/supabase';
import { Recipe } from '../../types/recipe';
import { useFavorites } from '../../context/FavoritesContext';
import RecipeCard from '../../components/RecipeCard';
import EmptyState from '../../components/EmptyState';
import { Colors } from '../../constants/theme';

// Favorietenscherm: toont enkel de recepten waarvan het ID in FavoritesContext staat.
export default function FavoritesScreen() {
  // Alle opgehaalde recepten uit Supabase.
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  // Laadstatus tijdens het ophalen van de recepten.
  const [loading, setLoading] = useState(true);

  // Haalt de favorietenlijst en hulp-functies op uit de Context.
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const router = useRouter();

  // Vernieuwt de receptenlijst telkens wanneer de gebruiker naar het Favorieten-tabblad gaat.
  useFocusEffect(
    useCallback(() => {
      fetchRecipes();
    }, [])
  );

  // Haalt de recepten op uit Supabase zodat nieuw toegevoegde of bewerkte recepten up-to-date zijn.
  const fetchRecipes = async () => {
    try {
      setLoading(true);
      const data = await getRecipes();
      setRecipes(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Houdt enkel de recepten over waarvan het ID lokaal als favoriet is opgeslagen.
  const favoriteRecipes = recipes.filter(recipe => favorites.includes(recipe.id));

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={favoriteRecipes}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <RecipeCard
            recipe={item}
            isFavorite={isFavorite(item.id)}
            onPress={() => router.push(`/recipe/${item.id}`)}
            onToggleFavorite={() => toggleFavorite(item.id)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            message="Geen andere favorieten."
            subMessage="Tik op het hartje bij een recept om het hier te bewaren."
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
});
