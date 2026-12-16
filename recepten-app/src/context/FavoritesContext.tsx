// src/context/FavoritesContext.tsx

import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Beschrijft welke gegevens en functies beschikbaar zijn via de FavoritesContext.
interface FavoritesContextType {
  favorites: string[];                    // Array met ID's van favoriete recepten
  toggleFavorite: (id: string) => void;   // Voegt een recept-ID toe of haalt het weg uit favorieten
  isFavorite: (id: string) => boolean;    // Geeft true terug als het recept in favorieten staat
}

// Maakt de React Context aan voor gedeelde favorieten tussen alle schermen.
const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

// Vaste opslagsleutel waaronder de favorieten in AsyncStorage bewaard worden.
const STORAGE_KEY = '@kookmaatje_favorites';

// Provider-component die de favorietenstate beheert en doorgeeft aan onderliggende schermen.
export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  // Lijst met favoriete recept-ID's in het geheugen van de app.
  const [favorites, setFavorites] = useState<string[]>([]);

  // Laadt bij het opstarten van de app één keer de opgeslagen favorieten uit AsyncStorage.
  useEffect(() => {
    loadFavorites();
  }, []);

  // Leest de JSON-lijst uit het lokale geheugen van de smartphone.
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

  // Schrijft de nieuwste lijst met favorieten als JSON-tekst weg naar AsyncStorage.
  const saveFavorites = async (updated: string[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Fout bij opslaan favorieten naar AsyncStorage:', error);
    }
  };

  // Wisselt de favorietstatus op basis van de meest recente state (prev) en slaat meteen lokaal op.
  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const updated = prev.includes(id)
        ? prev.filter((favId) => favId !== id)
        : [...prev, id];
      saveFavorites(updated);
      return updated;
    });
  };

  // Controleert snel of een gegeven recept-ID in de favorietenlijst voorkomt.
  const isFavorite = (id: string) => favorites.includes(id);

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite, isFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

// Custom hook om vanuit elk scherm eenvoudig toegang te krijgen tot de favorieten.
export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites moet binnen een FavoritesProvider gebruikt worden');
  }
  return context;
}
