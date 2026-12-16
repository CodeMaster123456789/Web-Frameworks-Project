// src/components/EmptyState.tsx

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/theme';

// Props die het bovenliggende scherm meegeeft om een lege lijst duidelijk uit te leggen.
interface EmptyStateProps {
  message: string;     // Hoofdboodschap (bijv. "Geen recepten gevonden.")
  subMessage?: string; // Optionele extra uitleg onder de hoofdboodschap
}

// Herbruikbare component die getoond wordt wanneer een FlatList geen items bevat.
export default function EmptyState({ message, subMessage }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>♡</Text>
      <Text style={styles.message}>{message}</Text>
      {subMessage && <Text style={styles.subMessage}>{subMessage}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    marginTop: 40,
  },
  icon: {
    fontSize: 64,
    color: Colors.border,
    marginBottom: 16,
  },
  message: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subMessage: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
