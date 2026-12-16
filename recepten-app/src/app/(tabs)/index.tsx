// src/app/(tabs)/index.tsx

import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  FlatList,
  ActivityIndicator,
  Text,
  Alert,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { deleteRecipe, getRecipes } from '../../services/supabase';
import { Recipe } from '../../types/recipe';
import { useFavorites } from '../../context/FavoritesContext';
import RecipeCard from '../../components/RecipeCard';
import SearchBar from '../../components/SearchBar';
import EmptyState from '../../components/EmptyState';
import { Colors } from '../../constants/theme';

// Startscherm: toont alle recepten uit Supabase, een zoekbalk en knoppen om te openen, bewerken of verwijderen.
export default function HomeScreen() {
  // State voor de opgehaalde lijst van recepten uit Supabase.
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  // State voor de huidige zoekterm in de zoekbalk.
  const [searchQuery, setSearchQuery] = useState('');
  // State om tijdens het ophalen een laadicoon te tonen.
  const [loading, setLoading] = useState(true);
  // State om een foutmelding te bewaren als Supabase niet bereikbaar is.
  const [error, setError] = useState<string | null>(null);

  // Haalt favorietenfuncties uit de gedeelde Context en de router voor navigatie.
  const { isFavorite, toggleFavorite } = useFavorites();
  const router = useRouter();

  // Herlaadt de recepten telkens wanneer het Home-scherm weer actief in beeld komt.
  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  // Haalt de recepten op uit Supabase en werkt de laad- en foutstatus bij.
  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await getRecipes();
      setRecipes(data);
      setError(null);
    } catch {
      setError('Kon recepten niet laden. Controleer je verbinding.');
    } finally {
      setLoading(false);
    }
  };

  // Verwijdert het recept uit Supabase, haalt het uit favorieten en werkt de lokale lijst bij.
  const executeDelete = async (recipe: Recipe) => {
    try {
      await deleteRecipe(recipe.id);

      if (isFavorite(recipe.id)) {
        toggleFavorite(recipe.id);
      }

      setRecipes((prev) => prev.filter((item) => item.id !== recipe.id));
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Kon het recept niet verwijderen uit Supabase.';
      console.error('Verwijderen mislukt:', message);

      Alert.alert(
        'Verwijderen mislukt',
        `${message}\n\nControleer of er in Supabase een DELETE-policy staat op de tabel "recipes".`
      );
    }
  };

  // Vraagt eerst bevestiging via een native dialoogvenster voordat een recept verwijderd wordt.
  const handleDeleteRecipe = (recipe: Recipe) => {
    if (!recipe.id) {
      Alert.alert('Fout', 'Dit recept heeft geen geldig ID en kan niet worden verwijderd.');
      return;
    }

    Alert.alert(
      'Recept verwijderen',
      `Weet je zeker dat je "${recipe.title}" wilt verwijderen?`,
      [
        { text: 'Annuleren', style: 'cancel' },
        {
          text: 'Verwijderen',
          style: 'destructive',
          onPress: () => executeDelete(recipe),
        },
      ]
    );
  };

  // Filtert de receptenlijst live op basis van de ingevoerde zoekterm.
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRecipes = recipes.filter((recipe) =>
    recipe.title.toLowerCase().includes(normalizedQuery)
  );

  // Toont een laadindicator zolang de data nog onderweg is.
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  // Toont een foutmelding als het laden mislukt is.
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Zoekbalk bovenaan die searchQuery bijwerkt */}
      <SearchBar value={searchQuery} onChangeText={setSearchQuery} />

      {/* Performante lijstweergave met FlatList voor alle gefilterde recepten */}
      <FlatList
        data={filteredRecipes}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <RecipeCard
            recipe={item}
            isFavorite={isFavorite(item.id)}
            onPress={() => router.push(`/recipe/${item.id}`)}
            onToggleFavorite={() => toggleFavorite(item.id)}
            onEdit={() => router.push(`/edit-recipe/${item.id}`)}
            onDelete={() => handleDeleteRecipe(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState message="Geen recepten gevonden." subMessage="Probeer een andere zoekterm." />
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
  errorText: {
    color: Colors.heartActive,
    fontSize: 16,
  },
});
