// src/components/RecipeCard.tsx

import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Recipe } from '../types/recipe';
import { Colors } from '../constants/theme';

// Standaardfoto voor het geval een recept in de database geen geldige afbeeldingslink heeft.
const FALLBACK_CARD_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80';

// Props en callbacks waarmee RecipeCard gegevens ontvangt en acties terugstuurt naar de parent.
interface RecipeCardProps {
  recipe: Recipe;               // Het receptobject dat op deze kaart getoond wordt
  isFavorite: boolean;          // Geeft aan of het hartje rood of grijs moet zijn
  onPress: () => void;          // Opent het detailscherm wanneer op de kaart getikt wordt
  onToggleFavorite: () => void; // Wisselt de favorietstatus bij tik op het hartje
  onEdit?: () => void;          // Optionele knop om het recept te bewerken (op Home)
  onDelete?: () => void;        // Optionele knop om het recept te verwijderen (op Home)
}

// Herbruikbare kaartcomponent voor één recept in de lijst op Home en Favorieten.
export default function RecipeCard({
  recipe,
  isFavorite,
  onPress,
  onToggleFavorite,
  onEdit,
  onDelete,
}: RecipeCardProps) {
  // Kiest de foto van het recept, of valt terug op de standaardfoto als image_url leeg is.
  const imageUri =
    recipe.image_url && recipe.image_url.trim().length > 0
      ? recipe.image_url
      : FALLBACK_CARD_IMAGE;

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <Image
        source={{ uri: imageUri }}
        style={styles.recipeImage}
        resizeMode="cover"
      />

      {/* Toont titel, categorie en bereidingstijd in het midden van de kaart */}
      <View style={styles.infoContainer}>
        <Text style={styles.title} numberOfLines={1}>{recipe.title}</Text>
        <Text style={styles.category}>{recipe.category}</Text>

        <View style={styles.timeBadge}>
          <Text style={styles.timeText}>{recipe.cook_minutes} min</Text>
        </View>
      </View>

      {/* Actieknoppen rechts op de kaart (favoriet, bewerken, verwijderen) */}
      <View style={styles.actionsContainer}>
        <Pressable
          onPress={onToggleFavorite}
          style={styles.heartButton}
          hitSlop={8}
        >
          <Text style={[styles.heartIcon, { color: isFavorite ? Colors.heartActive : Colors.heartInactive }]}>
            {isFavorite ? '♥' : '♡'}
          </Text>
        </Pressable>

        {onEdit && (
          <Pressable
            onPress={onEdit}
            style={styles.editButton}
            hitSlop={8}
            accessibilityLabel="Recept bewerken"
          >
            <Text style={styles.editIcon}>✎</Text>
          </Pressable>
        )}

        {onDelete && (
          <Pressable
            onPress={onDelete}
            style={styles.deleteButton}
            hitSlop={8}
            accessibilityLabel="Recept verwijderen"
          >
            <Text style={styles.deleteIcon}>🗑</Text>
          </Pressable>
        )}
      </View>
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
  recipeImage: {
    width: 64,
    height: 64,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: Colors.background,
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
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heartButton: {
    padding: 8,
  },
  heartIcon: {
    fontSize: 24,
  },
  editButton: {
    padding: 8,
  },
  editIcon: {
    fontSize: 20,
    color: '#2563eb',
  },
  deleteButton: {
    padding: 8,
  },
  deleteIcon: {
    fontSize: 20,
    color: '#dc2626',
  },
});
