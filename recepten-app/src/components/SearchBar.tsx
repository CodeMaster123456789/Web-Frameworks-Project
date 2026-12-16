// src/components/SearchBar.tsx

import React from 'react';
import { StyleSheet, TextInput, View, Text } from 'react-native';
import { Colors } from '../constants/theme';

// Props voor child-parent communicatie: de parent beheert de zoekterm en krijgt wijzigingen terug.
interface SearchBarProps {
  value: string;                        // Huidige zoektekst vanuit de parent
  onChangeText: (text: string) => void; // Callback die elke letterwijziging doorgeeft aan de parent
}

// Controlled zoekbalk-component voor het startscherm.
export default function SearchBar({ value, onChangeText }: SearchBarProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.searchIcon}>🔍</Text>
      <TextInput
        style={styles.input}
        placeholder="Zoek een recept..."
        placeholderTextColor="#888"
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 48,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
    fontSize: 16,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.textPrimary,
  },
});
