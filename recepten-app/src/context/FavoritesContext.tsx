// src/context/FavoritesContext.tsx
// React Context voor het beheren en lokaal opslaan van favoriete recept-IDs in AsyncStorage.

import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface FavoritesContextType {
  favorites: string[];                          // Lijst van favoriete recept ID's
  toggleFavorite: (id: string) => void;         // Functie om favoriet toe te voegen of te verwijderen
  isFavorite: (id: string) => boolean;          // Controleert of een recept favoriet is
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);
const STORAGE_KEY = '@kookmaatje_favorites';

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>([]);

  // Laad opgeslagen favorieten in bij het opstarten van de app
  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setFavorites(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Fout bij laden favorieten uit AsyncStorage:', error);
    }
  };

  // Sla favorieten op naar AsyncStorage zodra de lijst wijzigt
  const saveFavorites = async (updated: string[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Fout bij opslaan favorieten naar AsyncStorage:', error);
    }
  };

  // Wissel favorietstatus van een recept ID
  const toggleFavorite = (id: string) => {
    let updated: string[];
    if (favorites.includes(id)) {
      updated = favorites.filter(favId => favId !== id);
    } else {
      updated = [...favorites, id];
    }
    setFavorites(updated);
    saveFavorites(updated);
  };

  const isFavorite = (id: string) => favorites.includes(id);

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite, isFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites moet binnen een FavoritesProvider gebruikt worden');
  }
  return context;
}