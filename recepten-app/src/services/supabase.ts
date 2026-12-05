// src/services/supabase.ts
// Initialiseert de Supabase client en controleert of AsyncStorage veilig gebruikt kan worden.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { Recipe } from '../types/recipe';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_KEY!;

// Op webomgevingen gebruiken we standaard localStorage of slaan we de auth-opslag over om SSR-fouten te vermijden
const customStorage = Platform.OS === 'web' ? undefined : AsyncStorage;

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: customStorage,
    autoRefreshToken: true,
    persistSession: Platform.OS !== 'web',
    detectSessionInUrl: false,
  },
});

/**
 * Haalt alle recepten op uit de Supabase 'recipes' tabel.
 */
export async function getRecipes(): Promise<Recipe[]> {
  const { data, error } = await supabase
    .from('recipes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Fout bij ophalen recepten:', error.message);
    throw new Error(error.message);
  }

  return data || [];
}

/**
 * Voegt een nieuw recept toe aan de Supabase 'recipes' tabel.
 */
export async function addRecipe(newRecipe: Omit<Recipe, 'id' | 'created_at'>): Promise<void> {
  const { error } = await supabase
    .from('recipes')
    .insert([newRecipe]);

  if (error) {
    console.error('Fout bij toevoegen recept:', error.message);
    throw new Error(error.message);
  }
}