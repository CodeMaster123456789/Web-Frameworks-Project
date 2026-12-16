// src/app/recipe/[id].tsx

import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Image,
  Share,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import * as Notifications from 'expo-notifications';
import { getRecipeById } from '../../services/supabase';
import { Recipe } from '../../types/recipe';
import { useFavorites } from '../../context/FavoritesContext';
import { Colors } from '../../constants/theme';

// Fallback-foto als een recept geen eigen foto-URL heeft.
const FALLBACK_RECIPE_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80';

// Bepaalt hoe binnenkomende notificaties getoond worden wanneer de app open staat.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Zet een aantal seconden om naar het formaat MM:SS (bijv. 65 -> "01:05").
function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const minText = minutes < 10 ? `0${minutes}` : `${minutes}`;
  const secText = seconds < 10 ? `0${seconds}` : `${seconds}`;
  return `${minText}:${secText}`;
}

// Detailscherm: toont alle gegevens van één recept, plus voorlezen, kookwekker en delen.
export default function RecipeDetailScreen() {
  // Leest de dynamische [id]-parameter uit de huidige route.
  const { id } = useLocalSearchParams<{ id: string }>();

  // State voor het geladen recept en de laadstatus.
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  // State die bijhoudt of de tekst-naar-spraak stem momenteel aan het voorlezen is.
  const [isSpeaking, setIsSpeaking] = useState(false);
  // State voor de resterende seconden van de kookwekker (null wanneer de wekker uitstaat).
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  // Bewaart het oorspronkelijke aantal minuten zodat de eindmelding het juiste getal toont.
  const [activeMinutes, setActiveMinutes] = useState<number | null>(null);
  // Ref om te voorkomen dat de eindmelding van de timer twee keer na elkaar afgaat.
  const completionHandledRef = useRef(false);

  const { isFavorite, toggleFavorite } = useFavorites();
  const router = useRouter();

  // Haalt het recept op zodra het scherm opent of het ID wijzigt, en stopt spraak bij weggaan.
  useEffect(() => {
    fetchRecipeDetail();
    return () => {
      Speech.stop();
    };
  }, [id]);

  // Stuurt een lokale notificatie wanneer de kookwekker op 00:00 komt.
  const sendTimerFinishedNotification = async (recipeTitle: string, minutes: number) => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      let finalStatus = status;
      if (finalStatus !== 'granted') {
        const req = await Notifications.requestPermissionsAsync();
        finalStatus = req.status;
      }

      if (finalStatus !== 'granted') {
        return;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Kookwekker afgegaan!',
          body: `De wekker van ${minutes} ${minutes === 1 ? 'min' : 'minuten'} voor "${recipeTitle}" is afgegaan!`,
          sound: 'default',
        },
        trigger: null,
      });
    } catch {
      // Negeer als Expo Go de notificatie-aanroep blokkeert; het dialoogvenster op het scherm werkt altijd.
    }
  };

  // Telt de kookwekker elke seconde met 1 af en meldt wanneer de tijd voorbij is.
  useEffect(() => {
    if (secondsLeft === null) return;

    if (secondsLeft <= 0) {
      if (!completionHandledRef.current) {
        completionHandledRef.current = true;
        const finishedTitle = recipe?.title ?? 'het recept';
        const finishedMinutes = activeMinutes ?? recipe?.cook_minutes ?? 1;

        setSecondsLeft(null);
        setActiveMinutes(null);

        void sendTimerFinishedNotification(finishedTitle, finishedMinutes);
        Alert.alert(
          'Kookwekker afgegaan!',
          `De wekker van ${finishedMinutes} ${finishedMinutes === 1 ? 'min' : 'minuten'} voor "${finishedTitle}" is afgegaan.`
        );
      }
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft, recipe?.title, recipe?.cook_minutes, activeMinutes]);

  // Laadt de receptdetails uit Supabase op basis van het route-ID.
  const fetchRecipeDetail = async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const found = await getRecipeById(id);
      setRecipe(found);
    } catch (err) {
      console.error(err);
      Alert.alert('Fout', 'Kon het recept niet laden.');
    } finally {
      setLoading(false);
    }
  };

  // Start of stopt het voorlezen van titel, ingrediënten en bereidingsstappen via expo-speech.
  const handleReadAloud = () => {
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

  // Start de kookwekker voor recipe.cook_minutes minuten of stopt een lopende wekker.
  const handleKitchenTimer = async () => {
    if (!recipe) return;

    if (secondsLeft !== null && secondsLeft > 0) {
      completionHandledRef.current = true;
      setSecondsLeft(null);
      setActiveMinutes(null);
      Alert.alert('Kookwekker gestopt', 'De timer is stopgezet.');
      return;
    }

    if (!recipe.cook_minutes || recipe.cook_minutes <= 0) {
      Alert.alert('Ongeldige tijd', 'Dit recept heeft geen geldige bereidingstijd.');
      return;
    }

    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Meldingen staan uit',
          'Geef toestemming voor meldingen zodat je een melding krijgt wanneer de kookwekker afloopt.'
        );
      }
    } catch {
      // Negeer als Expo Go de permissie-aanroep niet ondersteunt; de afteltimer werkt gewoon door.
    }

    completionHandledRef.current = false;
    setActiveMinutes(recipe.cook_minutes);
    setSecondsLeft(recipe.cook_minutes * 60);
  };

  // Opent het standaard deelmenu van Android/iOS met het volledige recept als tekst.
  const handleShare = async () => {
    if (!recipe) return;

    const message =
      `Recept: ${recipe.title} (${recipe.cook_minutes} min)\n\n` +
      `Ingrediënten:\n${recipe.ingredients.map((item) => `• ${item}`).join('\n')}\n\n` +
      `Stappen:\n${recipe.steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}`;

    try {
      await Share.share({ message });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Kon niet delen.';
      Alert.alert('Delen mislukt', errMsg);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  // Netjes opvangen als het recept-ID niet bestaat in Supabase.
  if (!recipe) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundText}>Recept niet gevonden.</Text>
        <Pressable style={styles.backFallbackButton} onPress={() => router.back()}>
          <Text style={styles.actionButtonText}>Ga terug</Text>
        </Pressable>
      </View>
    );
  }

  const favorite = isFavorite(recipe.id);
  const imageUri =
    recipe.image_url && recipe.image_url.trim().length > 0
      ? recipe.image_url
      : FALLBACK_RECIPE_IMAGE;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Bovenbalk met terugknop, recepttitel en favorieten-hartje */}
      <View style={styles.headerBar}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <Text style={styles.iconText}>◀</Text>
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {recipe.title}
        </Text>
        <Pressable onPress={() => toggleFavorite(recipe.id)} style={styles.iconButton}>
          <Text style={[styles.heartIcon, { color: favorite ? '#FFFFFF' : Colors.heartInactive }]}>
            {favorite ? '♥' : '♡'}
          </Text>
        </Pressable>
      </View>

      {/* Grote receptfoto zonder bijsnijden */}
      <Image
        source={{ uri: imageUri }}
        style={styles.recipeImage}
        resizeMode="contain"
      />

      <Text style={styles.title}>{recipe.title}</Text>

      {/* Badges met bereidingstijd en categorie */}
      <View style={styles.badgeRow}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{recipe.cook_minutes} min</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{recipe.category}</Text>
        </View>
      </View>

      {/* Zichtbare afteltimer zolang de kookwekker loopt */}
      {secondsLeft !== null && secondsLeft > 0 && (
        <View style={styles.timerBox}>
          <Text style={styles.timerLabel}>Kookwekker loopt</Text>
          <Text style={styles.timerValue}>{formatTime(secondsLeft)}</Text>
        </View>
      )}

      {/* Lijst van benodigde ingrediënten */}
      <Text style={styles.sectionTitle}>Ingrediënten</Text>
      {recipe.ingredients.map((item, index) => (
        <Text key={index} style={styles.bulletItem}>
          • {item}
        </Text>
      ))}

      {/* Genummerde bereidingsstappen */}
      <Text style={styles.sectionTitle}>Stappen</Text>
      {recipe.steps.map((step, index) => (
        <Text key={index} style={styles.stepItem}>
          {index + 1}. {step}
        </Text>
      ))}

      {/* Actieknoppen voor voorlezen en kookwekker */}
      <View style={styles.actionRow}>
        <Pressable style={styles.actionButton} onPress={handleReadAloud}>
          <Text style={styles.actionButtonText}>
            {isSpeaking ? 'Stop voorlezen' : 'Lees voor'}
          </Text>
        </Pressable>

        <Pressable style={styles.actionButton} onPress={handleKitchenTimer}>
          <Text style={styles.actionButtonText}>
            {secondsLeft !== null && secondsLeft > 0 ? 'Stop wekker' : 'Kookwekker'}
          </Text>
        </Pressable>
      </View>

      {/* Deelknop onderaan het scherm */}
      <Pressable style={styles.shareButton} onPress={handleShare}>
        <Text style={styles.shareButtonText}>Deel recept</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: Colors.background,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 16,
  },
  notFoundText: {
    fontSize: 18,
    color: Colors.textPrimary,
    marginBottom: 16,
    fontWeight: '600',
  },
  backFallbackButton: {
    paddingHorizontal: 20,
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primary,
  },
  headerBar: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 8,
    marginBottom: 16,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  iconButton: {
    padding: 4,
  },
  iconText: {
    color: '#FFFFFF',
    fontSize: 18,
  },
  heartIcon: {
    fontSize: 24,
  },
  recipeImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: Colors.cardBackground,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  badge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  badgeText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  timerBox: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 16,
  },
  timerLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 4,
  },
  timerValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  bulletItem: {
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: 4,
    lineHeight: 22,
  },
  stepItem: {
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: 8,
    lineHeight: 22,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  actionButton: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    marginHorizontal: 4,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  shareButton: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 10,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: Colors.cardBackground,
  },
  shareButtonText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});
