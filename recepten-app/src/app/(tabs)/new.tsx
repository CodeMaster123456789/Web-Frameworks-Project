// src/app/(tabs)/new.tsx
// Formulier om een nieuw recept toe te voegen aan Supabase en terug te keren naar Home.

import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, Pressable, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { addRecipe } from '../../services/supabase';
import { Colors } from '../../constants/theme';

export default function NewRecipeScreen() {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [cookMinutes, setCookMinutes] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const router = useRouter();

  const handleSave = async () => {
    // Eenvoudige formulier validatie
    if (!title || !category || !cookMinutes || !ingredients || !steps) {
      Alert.alert('Fout', 'Vul alle velden in alstublieft.');
      return;
    }

    const minutesNum = parseInt(cookMinutes, 10);
    if (isNaN(minutesNum)) {
      Alert.alert('Fout', 'Bereidingstijd moet een geldig getal in minuten zijn.');
      return;
    }

    try {
      setSubmitting(true);
      // Splits ingrediënten en stappen per regel
      const ingredientsList = ingredients.split('\n').filter(i => i.trim() !== '');
      const stepsList = steps.split('\n').filter(s => s.trim() !== '');

      await addRecipe({
        title,
        category,
        cook_minutes: minutesNum,
        ingredients: ingredientsList,
        steps: stepsList,
      });

      Alert.alert('Succes', 'Je recept is toegevoegd!');
      // Reset velden en navigeer terug naar Home (tab 1)
      setTitle('');
      setCategory('');
      setCookMinutes('');
      setIngredients('');
      setSteps('');
      router.replace('../(tabs)');
    } catch (err) {
      Alert.alert('Fout', 'Kon het recept niet opslaan in Supabase.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.label}>Titel</Text>
        <TextInput
          style={styles.input}
          placeholder="Bijv. Pasta pesto"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Categorie</Text>
        <TextInput
          style={styles.input}
          placeholder="Bijv. Pasta, Ontbijt, Hoofdgerecht"
          value={category}
          onChangeText={setCategory}
        />

        <Text style={styles.label}>Bereidingstijd (minuten)</Text>
        <TextInput
          style={styles.input}
          placeholder="Bijv. 25"
          keyboardType="numeric"
          value={cookMinutes}
          onChangeText={setCookMinutes}
        />

        <Text style={styles.label}>Ingrediënten (1 per regel)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="200 g pasta&#10;2 el pesto"
          multiline
          numberOfLines={4}
          value={ingredients}
          onChangeText={setIngredients}
        />

        <Text style={styles.label}>Stappen (1 per regel)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Kook de pasta in water.&#10;Giet af en meng met pesto."
          multiline
          numberOfLines={4}
          value={steps}
          onChangeText={setSteps}
        />

        <Pressable
          style={[styles.saveButton, submitting && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={submitting}
        >
          <Text style={styles.saveButtonText}>{submitting ? 'Bezig met opslaan...' : 'Opslaan'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: Colors.background,
    paddingBottom: 40,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});