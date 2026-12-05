// src/components/RecipeCard.tsx
// Component voor het weergeven van een recept in een lijst (Home en Favorieten).

import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Recipe } from '../types/recipe';
import { Colors } from '../constants/theme';

interface RecipeCardProps {
  recipe: Recipe;
  isFavorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
}

export default function RecipeCard({ recipe, isFavorite, onPress, onToggleFavorite }: RecipeCardProps) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      {/* Placeholder afbeelding stijl uit wireframe */}
      <View style={styles.imagePlaceholder}>
        <View style={styles.imageInnerCircle} />
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.title} numberOfLines={1}>{recipe.title}</Text>
        <Text style={styles.category}>{recipe.category}</Text>
        
        <View style={styles.timeBadge}>
          <Text style={styles.timeText}>{recipe.cook_minutes} min</Text>
        </View>
      </View>

      {/* Favoriet hartje knop */}
      <Pressable onPress={onToggleFavorite} style={styles.heartButton}>
        <Text style={[styles.heartIcon, { color: isFavorite ? Colors.heartActive : Colors.heartInactive }]}>
          {isFavorite ? '♥' : '♡'}
        </Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  imagePlaceholder: {
    width: 64,
    height: 64,
    backgroundColor: '#E5C158', // Zandkleurige achtergrond uit wireframe
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  imageInnerCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#C85A32', // Orde/rode cirkel uit wireframe
  },
  infoContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  category: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  timeBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  timeText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
  },
  heartButton: {
    padding: 8,
  },
  heartIcon: {
    fontSize: 24,
  },
});