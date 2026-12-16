// src/services/supabase.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { Recipe } from '../types/recipe';

// Leest de Supabase-projectgegevens uit het .env-bestand.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_KEY!;

// Op smartphones gebruiken we AsyncStorage om eventuele sessies lokaal te bewaren.
const customStorage = Platform.OS === 'web' ? undefined : AsyncStorage;

// Maakt één centrale verbinding met Supabase voor de hele app.
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: customStorage,
    autoRefreshToken: true,
    persistSession: Platform.OS !== 'web',
    detectSessionInUrl: false,
  },
});

// Haalt alle recepten op uit de tabel 'recipes', gesorteerd van nieuw naar oud.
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

// Haalt één specifiek recept op via zijn unieke ID (gebruikt op Detail en Bewerken).
export async function getRecipeById(id: string): Promise<Recipe | null> {
  const { data, error } = await supabase
    .from('recipes')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Fout bij ophalen recept:', error.message);
    throw new Error(error.message);
  }

  return data;
}

// Voegt een nieuw recept toe aan Supabase (id en created_at worden door de database zelf gemaakt).
export async function addRecipe(newRecipe: Omit<Recipe, 'id' | 'created_at'>): Promise<void> {
  const { error } = await supabase
    .from('recipes')
    .insert([newRecipe]);

  if (error) {
    console.error('Fout bij toevoegen recept:', error.message);
    throw new Error(error.message);
  }
}

// Werkt een bestaand recept bij op basis van zijn ID.
export async function updateRecipe(
  id: string,
  updatedRecipe: Omit<Recipe, 'id' | 'created_at'>
): Promise<void> {
  const { error } = await supabase
    .from('recipes')
    .update(updatedRecipe)
    .eq('id', id);

  if (error) {
    console.error('Fout bij bijwerken recept:', error.message);
    throw new Error(error.message);
  }
}

// Verwijdert een recept definitief uit de tabel 'recipes'.
export async function deleteRecipe(id: string): Promise<void> {
  const { error } = await supabase
    .from('recipes')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Fout bij verwijderen recept:', error.message);
    throw new Error(error.message);
  }
}

// Zet een Base64-tekstreeks van een gekozen foto om naar ruwe bytes (Uint8Array) voor upload op mobiel.
function decodeBase64ToBytes(base64: string): Uint8Array {
  // Verwijdert eventuele data-URL prefix vooraan de Base64-string.
  const cleanBase64 = base64.replace(/^data:image\/\w+;base64,/, '');

  // Gebruikt de ingebouwde atob-functie als die beschikbaar is op het toestel.
  if (typeof globalThis.atob === 'function') {
    const binaryString = globalThis.atob(cleanBase64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  // Handmatige omzetting als fallback voor omgevingen zonder atob.
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const filtered = cleanBase64.replace(/[^A-Za-z0-9+/=]/g, '');
  const output: number[] = [];

  for (let i = 0; i < filtered.length; i += 4) {
    const c1 = alphabet.indexOf(filtered[i]);
    const c2 = alphabet.indexOf(filtered[i + 1]);
    const c3 = filtered[i + 2] === '=' ? -1 : alphabet.indexOf(filtered[i + 2]);
    const c4 = filtered[i + 3] === '=' ? -1 : alphabet.indexOf(filtered[i + 3]);

    output.push((c1 * 4) + Math.floor(c2 / 16));
    if (c3 !== -1) {
      output.push(((c2 % 16) * 16) + Math.floor(c3 / 4));
    }
    if (c4 !== -1) {
      output.push(((c3 % 4) * 64) + c4);
    }
  }

  return new Uint8Array(output);
}

// Uploadt een gekozen foto naar de Supabase Storage bucket 'recipe-images' en geeft de publieke URL terug.
export async function uploadRecipeImage(uri: string, base64?: string | null): Promise<string> {
  let fileBytes: Uint8Array;

  // Op Android/iOS gebruiken we bij voorkeur base64 zodat een lokale content:// URI nooit 0 bytes oplevert.
  if (base64) {
    fileBytes = decodeBase64ToBytes(base64);
  } else {
    const response = await fetch(uri);
    const arrayBuffer = await response.arrayBuffer();
    fileBytes = new Uint8Array(arrayBuffer);
  }

  // Controleert of het bestand niet leeg is voordat we het uploaden.
  if (fileBytes.byteLength === 0) {
    throw new Error('De gekozen foto is leeg. Kies een andere afbeelding.');
  }

  // Bepaalt de bestandsextensie en het juiste MIME-type van de afbeelding.
  const fileExt = uri.split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
  const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(fileExt) ? fileExt : 'jpg';
  const contentType =
    safeExt === 'png'
      ? 'image/png'
      : safeExt === 'webp'
        ? 'image/webp'
        : 'image/jpeg';

  // Genereert een unieke bestandsnaam zodat bestaande foto's niet overschreven worden.
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${safeExt}`;

  // Uploadt de bytes naar Supabase Storage.
  const { error } = await supabase.storage
    .from('recipe-images')
    .upload(fileName, fileBytes, {
      contentType,
      upsert: false,
    });

  if (error) {
    console.error('Fout bij uploaden foto:', error.message);
    throw new Error(error.message);
  }

  // Haalt de publieke link op waarmee het recept de foto kan tonen.
  const { data } = supabase.storage.from('recipe-images').getPublicUrl(fileName);
  return data.publicUrl;
}
