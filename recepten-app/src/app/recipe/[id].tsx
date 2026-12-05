// src/app/recipe/[id].tsx
// Detail scherm: leest het ID uit de route, toont ingrediënten/stappen en biedt spraak- en wekkerfuncties.

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import * as Notifications from 'expo-notifications';
import * as Sharing from 'expo-sharing';
import { getRecipes } from '../../services/supabase';
import { Recipe } from '../../types/recipe';
import { useFavorites } from '../../context/FavoritesContext';
import { Colors } from '../../constants/theme';

// Vervang dit gedeelte bovenaan in je src/app/recipe/[id].tsx bestand:
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, // Vervangt het oude shouldShowAlert
    shouldShowList: true,   // Nieuw verplicht veld in de huidige expo-notifications versie
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const { isFavorite, toggleFavorite } = useFavorites();
  const router = useRouter();

  useEffect(() => {
    fetchRecipeDetail();
    return () => {
      Speech.stop();
    };
  }, [id]);

  const fetchRecipeDetail = async () => {
    try {
      setLoading(true);
      const allRecipes = await getRecipes();
      const found = allRecipes.find(r => r.id === id);
      if (found) {
        setRecipe(found);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReadAloud = async () => {
    if (!recipe) return;

    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }

    const textToRead = `Recept: ${recipe.title}. Ingrediënten: ${recipe.ingredients.join(', ')}. Stappen: ${recipe.steps.join('. ')}`;
    
    setIsSpeaking(true);
    Speech.speak(textToRead, {
      language: 'nl-NL',
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleKitchenTimer = async () => {
    if (!recipe) return;

    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Meldingen staan uit', 'Geef toestemming voor meldingen om de kookwekker te kunnen gebruiken.');
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Kookwekker klaar! ⏱️',
        body: `Je gerecht "${recipe.title}" is klaar na ${recipe.cook_minutes} minuten!`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: recipe.cook_minutes * 60,
      },
    });

    Alert.alert('Kookwekker ingesteld!', `Je ontvangt een melding over ${recipe.cook_minutes} minuten.`);
  };

  const handleShare = async () => {
    if (!recipe) return;
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      Alert.alert('Delen niet mogelijk', 'Delen wordt op dit apparaat niet ondersteund.');
      return;
    }

    await Sharing.shareAsync(`Bekijk dit lekkere recept van KookMaatje: ${recipe.title}`);
  };

  if (loading || !recipe) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const favorite = isFavorite(recipe.id);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerBar}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <Text style={styles.iconText}>◀</Text>
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{recipe.title}</Text>
        <Pressable onPress={() => toggleFavorite(recipe.id)} style={styles.iconButton}>
          <Text style={[styles.heartIcon, { color: favorite ? '#FFFFFF' : Colors.heartInactive }]}>
            {favorite ? '♥' : '♡'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.imagePlaceholder}>
        <View style={styles.imageInnerCircle} />
      </View>

      <Text style={styles.title}>{recipe.title}</Text>
      
      <View style={styles.badgeRow}>
        <View style={styles.badge}><Text style={styles.badgeText}>{recipe.cook_minutes} min</Text></View>
        <View style={styles.badge}><Text style={styles.badgeText}>{recipe.category}</Text></View>
      </View>

      <Text style={styles.sectionTitle}>Ingrediënten</Text>
      {recipe.ingredients.map((item, index) => (
        <Text key={index} style={styles.bulletItem}>• {item}</Text>
      ))}

      <Text style={styles.sectionTitle}>Stappen</Text>
      {recipe.steps.map((step, index) => (
        <Text key={index} style={styles.stepItem}>{index + 1}. {step}</Text>
      ))}

      <View style={styles.actionRow}>
        <Pressable style={[styles.actionButton]} onPress={handleReadAloud}>
          <Text style={styles.actionButtonText}>{isSpeaking ? 'Stop voorlezen' : 'Lees voor'}</Text>
        </Pressable>

        <Pressable style={[styles.actionButton]} onPress={handleKitchenTimer}>
          <Text style={styles.actionButtonText}>Kookwekker</Text>
        </Pressable>
      </View>

      <Pressable style={styles.shareButton} onPress={handleShare}>
        <Text style={styles.shareButtonText}>Delen (optioneel)</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: Colors.background, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background },
  headerBar: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 14, borderRadius: 8, marginBottom: 16 },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', flex: 1, textAlign: 'center' },
  iconButton: { padding: 4 },
  iconText: { color: '#FFFFFF', fontSize: 18 },
  heartIcon: { fontSize: 24 },
  imagePlaceholder: { width: '100%', height: 180, backgroundColor: '#E5C158', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  imageInnerCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#C85A32' },
  title: { fontSize: 24, fontWeight: 'bold', color: Colors.textPrimary, marginBottom: 8 },
  badgeRow: { flexDirection: 'row', marginBottom: 16 },
  badge: { backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginRight: 8 },
  badgeText: { color: Colors.primary, fontWeight: '600', fontSize: 14 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.primary, marginTop: 16, marginBottom: 8 },
  bulletItem: { fontSize: 16, color: Colors.textPrimary, marginBottom: 4, lineHeight: 22 },
  stepItem: { fontSize: 16, color: Colors.textPrimary, marginBottom: 8, lineHeight: 22 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 },
  actionButton: { flex: 1, height: 48, borderRadius: 10, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary, marginHorizontal: 4 },
  actionButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  shareButton: { borderWidth: 1, borderColor: Colors.primary, borderRadius: 10, height: 48, justifyContent: 'center', alignItems: 'center', marginTop: 12, backgroundColor: Colors.cardBackground },
  shareButtonText: { color: Colors.primary, fontSize: 16, fontWeight: '600' },
});