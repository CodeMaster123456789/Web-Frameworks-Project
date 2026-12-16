// src/app/(tabs)/new.tsx

import React, { ComponentRef, useRef, useState } from 'react';
import {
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
import { useRouter } from 'expo-router';
import { addRecipe, uploadRecipeImage } from '../../services/supabase';
import { Colors } from '../../constants/theme';

// Vaste lijst met categorieën waaruit de gebruiker kan kiezen.
const CATEGORY_OPTIONS = [
  'Ontbijt',
  'Lunch',
  'Hoofdgerecht',
  'Pasta',
  'Soep',
  'Snack',
  'Dessert',
];

// Genereert een array met de getallen 1 tot en met 60 voor de bereidingstijd in minuten.
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, index) => index + 1);

// Sleutels voor de tekstvelden waar we automatisch naartoe scrollen bij focus.
type FieldKey = 'title' | 'ingredients' | 'steps';

// Scherm om een nieuw recept inclusief foto aan te maken en op te slaan in Supabase.
export default function NewRecipeScreen() {
  const router = useRouter();
  // Verwijzing naar de ScrollView om naar het actieve invoerveld te scrollen.
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // Bewaart de verticale Y-positie van elk tekstveld op het scherm.
  const fieldPositionsRef = useRef<Record<FieldKey, number>>({
    title: 0,
    ingredients: 0,
    steps: 0,
  });

  // Formulierstates (controlled components) voor alle velden van een nieuw recept.
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0]);
  const [cookMinutes, setCookMinutes] = useState<number>(15);
  const [ingredientsText, setIngredientsText] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  // Voorkomt dubbel verzenden terwijl de foto uploadt en het recept wordt opgeslagen.
  const [submitting, setSubmitting] = useState(false);

  // Slaat de Y-positie van een veld op zodra React Native het op het scherm plaatst.
  const handleFieldLayout = (field: FieldKey, y: number) => {
    fieldPositionsRef.current[field] = y;
  };

  // Scrollt het gekozen veld netjes in beeld zodra het toetsenbord opent.
  const handleFocusField = (field: FieldKey) => {
    const targetY = Math.max(0, fieldPositionsRef.current[field] - 24);
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({
        y: targetY,
        animated: true,
      });
    }, 150);
  };

  // Vraagt galerijtoestemming en opent de fotokiezer met Base64-data voor Supabase Storage.
  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Toestemming vereist',
        'Geef toegang tot je galerij om een foto van het recept toe te voegen.'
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
      setImageUri(result.assets[0].uri);
      setImageBase64(result.assets[0].base64 ?? null);
    }
  };

  // Valideert alle invoer, uploadt de foto en bewaart het nieuwe recept in Supabase.
  const handleSave = async () => {
    const trimmedTitle = title.trim();
    const trimmedCategory = category.trim();
    const parsedMinutes = Number(cookMinutes);

    // Zet de tekst uit het ingrediëntenveld om naar een array (1 item per niet-lege regel).
    const ingredients = ingredientsText
      .split('\n')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    // Zet de tekst uit het stappenveld om naar een array van bereidingsstappen.
    const steps = stepsText
      .split('\n')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    // Controleert of er een foto gekozen is.
    if (!imageUri) {
      Alert.alert(
        'Foto verplicht',
        'Kies eerst een foto van het nieuwe recept voordat je opslaat.'
      );
      return;
    }

    // Controleert of titel, categorie en bereidingstijd geldig zijn.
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

    // Controleert of er minstens één ingrediënt en één stap zijn ingevuld.
    if (ingredients.length === 0 || steps.length === 0) {
      Alert.alert(
        'Ontbrekende gegevens',
        'Vul minstens één ingrediënt en één stap in.'
      );
      return;
    }

    try {
      setSubmitting(true);

      // Uploadt eerst de foto en ontvangt de publieke URL terug.
      const uploadedImageUrl = await uploadRecipeImage(imageUri, imageBase64);

      // Schrijft het volledige recept naar de Supabase-tabel 'recipes'.
      await addRecipe({
        title: trimmedTitle,
        category: trimmedCategory,
        cook_minutes: parsedMinutes,
        ingredients,
        steps,
        image_url: uploadedImageUrl,
      });

      // Zet het formulier weer leeg voor een volgend nieuw recept.
      setTitle('');
      setCategory(CATEGORY_OPTIONS[0]);
      setCookMinutes(15);
      setIngredientsText('');
      setStepsText('');
      setImageUri(null);
      setImageBase64(null);

      Alert.alert('Opgeslagen', 'Je nieuwe recept met foto is toegevoegd aan KookMaatje.');
      // Keert terug naar het Home-scherm waar de lijst automatisch herlaadt.
      router.replace('/(tabs)');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Onbekende fout bij opslaan.';
      Alert.alert('Fout bij opslaan', message);
    } finally {
      setSubmitting(false);
    }
  };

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
        <Text style={styles.heading}>Nieuw recept</Text>

        {/* Knop en voorbeeldweergave voor de receptfoto */}
        <Text style={styles.label}>Foto van het recept (verplicht)</Text>
        <Pressable style={styles.imagePickerButton} onPress={handlePickImage}>
          <Text style={styles.imagePickerText}>
            {imageUri ? 'Andere foto kiezen' : '+ Foto van recept toevoegen'}
          </Text>
        </Pressable>

        {imageUri && (
          <View style={styles.previewContainer}>
            <Image
              source={{ uri: imageUri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
            <Pressable
              onPress={() => {
                setImageUri(null);
                setImageBase64(null);
              }}
              style={styles.removeImageButton}
            >
              <Text style={styles.removeImageText}>Foto verwijderen</Text>
            </Pressable>
          </View>
        )}

        {/* Invoerveld voor de titel van het gerecht */}
        <View
          onLayout={(e) => handleFieldLayout('title', e.nativeEvent.layout.y)}
        >
          <Text style={styles.label}>Titel</Text>
          <TextInput
            style={styles.input}
            placeholder="Bijv. Kekab"
            value={title}
            onChangeText={setTitle}
            onFocus={() => handleFocusField('title')}
          />
        </View>

        {/* Klikbare categorie-opties */}
        <Text style={styles.label}>Categorie</Text>
        <View style={styles.chipsWrap}>
          {CATEGORY_OPTIONS.map((option) => {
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

        {/* Horizontaal scrollbare keuze voor bereidingstijd van 1 tot 60 minuten */}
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

        {/* Tekstvak voor de ingrediëntenlijst */}
        <View
          onLayout={(e) => handleFieldLayout('ingredients', e.nativeEvent.layout.y)}
        >
          <Text style={styles.label}>Ingrediënten (1 per regel)</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder={'1 kg Gemengd vlees'}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            value={ingredientsText}
            onChangeText={setIngredientsText}
            onFocus={() => handleFocusField('ingredients')}
          />
        </View>

        {/* Tekstvak voor de bereidingsstappen */}
        <View
          onLayout={(e) => handleFieldLayout('steps', e.nativeEvent.layout.y)}
        >
          <Text style={styles.label}>Stappen (1 per regel)</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder={'Pak een barbeque set en grill maar'}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            value={stepsText}
            onChangeText={setStepsText}
            onFocus={() => handleFocusField('steps')}
          />
        </View>

        {/* Verzenden en opslaan naar Supabase */}
        <Pressable
          style={[styles.button, submitting && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={submitting}
        >
          <Text style={styles.buttonText}>
            {submitting ? 'Bezig met foto uploaden en opslaan...' : 'Recept opslaan'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    padding: 16,
    paddingBottom: 240,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16,
    color: Colors.textPrimary,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: Colors.textSecondary,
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
    marginBottom: 8,
    backgroundColor: Colors.cardBackground,
  },
  removeImageButton: {
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  removeImageText: {
    color: '#dc2626',
    fontWeight: '600',
    fontSize: 14,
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
    backgroundColor: Colors.cardBackground,
  },
  minuteChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cardBackground,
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
    backgroundColor: Colors.cardBackground,
    color: Colors.textPrimary,
  },
  multiline: {
    minHeight: 100,
  },
  button: {
    backgroundColor: '#16a34a',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});
