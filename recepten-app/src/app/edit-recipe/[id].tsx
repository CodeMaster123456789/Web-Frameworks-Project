// src/app/edit-recipe/[id].tsx

import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getRecipeById, updateRecipe, uploadRecipeImage } from '../../services/supabase';
import { Colors } from '../../constants/theme';

// Vaste lijst met categorieën waaruit de gebruiker bij het bewerken kan kiezen.
const CATEGORY_OPTIONS = [
  'Ontbijt',
  'Lunch',
  'Hoofdgerecht',
  'Pasta',
  'Soep',
  'Snack',
  'Dessert',
];

// Array met minuten van 1 tot en met 60 voor de bereidingstijd.
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, index) => index + 1);

// Sleutels van de invoersecties waar we bij focus automatisch naartoe kunnen scrollen.
type FieldKey = 'title' | 'category' | 'cookMinutes' | 'ingredients' | 'steps';

// Scherm om een bestaand recept aan te passen en op te slaan in Supabase.
export default function EditRecipeScreen() {
  // Leest het recept-ID uit de route (bijv. /edit-recipe/123).
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  // Verwijzing naar de ScrollView om naar het actieve invoerveld te scrollen.
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // Bewaart de verticale Y-positie van elk formulieronderdeel.
  const fieldPositionsRef = useRef<Record<FieldKey, number>>({
    title: 0,
    category: 0,
    cookMinutes: 0,
    ingredients: 0,
    steps: 0,
  });

  // Formulierstates die eerst worden gevuld met de bestaande waarden uit Supabase.
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0]);
  const [cookMinutes, setCookMinutes] = useState<number>(15);
  const [ingredientsText, setIngredientsText] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  // Tijdelijke state wanneer de gebruiker een nieuwe foto kiest ter vervanging van de huidige.
  const [newImageUri, setNewImageUri] = useState<string | null>(null);
  const [newImageBase64, setNewImageBase64] = useState<string | null>(null);
  // Laad- en opslagstatus voor visuele feedback.
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Haalt het bestaande recept op bij het openen van het scherm en vult het formulier.
  useEffect(() => {
    const loadRecipe = async () => {
      if (!id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const recipe = await getRecipeById(id);
        if (recipe) {
          setTitle(recipe.title);
          setCategory(recipe.category || CATEGORY_OPTIONS[0]);

          // Zorgt dat de geladen bereidingstijd binnen het bereik 1 t/m 60 minuten valt.
          const clampedMinutes = Math.min(
            60,
            Math.max(1, Number(recipe.cook_minutes) || 15)
          );
          setCookMinutes(clampedMinutes);

          // Zet de arrays met ingrediënten en stappen om naar regels tekst voor de TextInputs.
          setIngredientsText((recipe.ingredients || []).join('\n'));
          setStepsText((recipe.steps || []).join('\n'));
          setImageUrl(recipe.image_url || '');
        }
      } catch {
        Alert.alert('Fout', 'Kon het recept niet laden om te bewerken.');
      } finally {
        setLoading(false);
      }
    };

    loadRecipe();
  }, [id]);

  // Bewaart de verticale positie van een invoerblok zodra het scherm gerenderd is.
  const handleFieldLayout = (field: FieldKey, y: number) => {
    fieldPositionsRef.current[field] = y;
  };

  // Scrollt naar het aangeklikte invoerveld zodat het toetsenbord het vak niet bedekt.
  const handleFocusField = (field: FieldKey) => {
    const targetY = Math.max(0, fieldPositionsRef.current[field] - 24);
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({
        y: targetY,
        animated: true,
      });
    }, 150);
  };

  // Opent de fotogalerij om optioneel een nieuwe foto voor het recept te kiezen.
  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Toestemming vereist',
        'Geef toegang tot je galerij om een foto te kiezen.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setNewImageUri(result.assets[0].uri);
      setNewImageBase64(result.assets[0].base64 ?? null);
    }
  };

  // Valideert de aangepaste velden, uploadt eventueel een nieuwe foto en werkt Supabase bij.
  const handleUpdate = async () => {
    if (!id) return;

    const trimmedTitle = title.trim();
    const trimmedCategory = category.trim();
    const parsedMinutes = Number(cookMinutes);

    const ingredients = ingredientsText
      .split('\n')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    const steps = stepsText
      .split('\n')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    if (
      !trimmedTitle ||
      !trimmedCategory ||
      !Number.isInteger(parsedMinutes) ||
      parsedMinutes < 1 ||
      parsedMinutes > 60
    ) {
      Alert.alert(
        'Ongeldige invoer',
        'Vul een titel in en kies een categorie en bereidingstijd (1 tot 60 minuten).'
      );
      return;
    }

    if (ingredients.length === 0 || steps.length === 0) {
      Alert.alert(
        'Ontbrekende gegevens',
        'Vul minstens één ingrediënt en één stap in.'
      );
      return;
    }

    try {
      setSaving(true);

      // Gebruikt de bestaande foto-URL tenzij de gebruiker een nieuwe foto heeft geselecteerd.
      let finalImageUrl = imageUrl;
      if (newImageUri) {
        finalImageUrl = await uploadRecipeImage(newImageUri, newImageBase64);
      }

      // Werkt het recept bij in Supabase.
      await updateRecipe(id, {
        title: trimmedTitle,
        category: trimmedCategory,
        cook_minutes: parsedMinutes,
        ingredients,
        steps,
        image_url: finalImageUrl,
      });

      Alert.alert('Bijgewerkt', 'Je wijzigingen zijn opgeslagen.');
      router.back();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Onbekende fout bij bijwerken.';
      Alert.alert('Fout bij bijwerken', message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  // Toont de nieuw gekozen foto als voorbeeld, of anders de huidige foto uit Supabase.
  const previewSourceUri = newImageUri || imageUrl;
  // Voegt een eventuele oudere categorienaam uit de database toe zodat die ook zichtbaar blijft.
  const availableCategories =
    category && !CATEGORY_OPTIONS.includes(category)
      ? [category, ...CATEGORY_OPTIONS]
      : CATEGORY_OPTIONS;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Groene bovenbalk met terugknop en titel */}
        <View style={styles.headerBar}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>◀</Text>
          </Pressable>
          <Text style={styles.heading}>Recept bewerken</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.formCard}>
          {/* Fotosectie met knop om een andere foto te kiezen en het huidige voorbeeld */}
          <Text style={styles.label}>Foto van het recept</Text>
          <Pressable style={styles.imagePickerButton} onPress={handlePickImage}>
            <Text style={styles.imagePickerText}>
              {previewSourceUri ? 'Andere foto kiezen' : '+ Foto kiezen'}
            </Text>
          </Pressable>

          {previewSourceUri ? (
            <View style={styles.previewContainer}>
              <Image
                source={{ uri: previewSourceUri }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            </View>
          ) : null}

          {/* Titelveld */}
          <View
            onLayout={(e) => handleFieldLayout('title', e.nativeEvent.layout.y)}
          >
            <Text style={styles.label}>Titel</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              onFocus={() => handleFocusField('title')}
              placeholderTextColor={Colors.textSecondary}
            />
          </View>

          {/* Categorie-opties */}
          <View
            onLayout={(e) => handleFieldLayout('category', e.nativeEvent.layout.y)}
          >
            <Text style={styles.label}>Categorie</Text>
            <View style={styles.chipsWrap}>
              {availableCategories.map((option) => {
                const selected = category === option;
                return (
                  <Pressable
                    key={option}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setCategory(option)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Horizontale lijst met bereidingstijden van 1 tot 60 minuten */}
          <View
            onLayout={(e) => handleFieldLayout('cookMinutes', e.nativeEvent.layout.y)}
          >
            <Text style={styles.label}>Bereidingstijd (1 tot 60 minuten)</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.minutesScroll}
            >
              {MINUTE_OPTIONS.map((minute) => {
                const selected = cookMinutes === minute;
                return (
                  <Pressable
                    key={minute}
                    style={[styles.minuteChip, selected && styles.chipSelected]}
                    onPress={() => setCookMinutes(minute)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {minute} min
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Tekstvak voor ingrediënten */}
          <View
            onLayout={(e) => handleFieldLayout('ingredients', e.nativeEvent.layout.y)}
          >
            <Text style={styles.label}>Ingrediënten (1 per regel)</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={ingredientsText}
              onChangeText={setIngredientsText}
              onFocus={() => handleFocusField('ingredients')}
              placeholderTextColor={Colors.textSecondary}
            />
          </View>

          {/* Tekstvak voor bereidingsstappen */}
          <View
            onLayout={(e) => handleFieldLayout('steps', e.nativeEvent.layout.y)}
          >
            <Text style={styles.label}>Stappen (1 per regel)</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={stepsText}
              onChangeText={setStepsText}
              onFocus={() => handleFocusField('steps')}
              placeholderTextColor={Colors.textSecondary}
            />
          </View>

          {/* Opslaanknop voor de wijzigingen */}
          <Pressable
            style={[styles.button, saving && styles.buttonDisabled]}
            onPress={handleUpdate}
            disabled={saving}
          >
            <Text style={styles.buttonText}>
              {saving ? 'Bezig met opslaan...' : 'Wijzigingen opslaan'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  container: {
    padding: 16,
    paddingBottom: 240,
  },
  headerBar: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 16,
  },
  backButton: {
    padding: 4,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  heading: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  headerSpacer: {
    width: 26,
  },
  formCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: Colors.primary,
  },
  imagePickerButton: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: Colors.primaryLight,
  },
  imagePickerText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  previewContainer: {
    marginBottom: 14,
    alignItems: 'center',
  },
  previewImage: {
    width: 240,
    height: 160,
    borderRadius: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  minuteChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    marginRight: 8,
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  minutesScroll: {
    paddingBottom: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 14,
    backgroundColor: Colors.background,
    color: Colors.textPrimary,
  },
  multiline: {
    minHeight: 100,
  },
  button: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
