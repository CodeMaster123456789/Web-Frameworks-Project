// src/types/recipe.ts
// TypeScript interface voor een recept in Supabase en de applicatie.

export interface Recipe {
  id: string;             // Unieke identifier (UUID of string)
  title: string;          // Titel van het gerecht (bijv. "Pasta pesto")
  category: string;       // Categorie (bijv. "Pasta", "Ontbijt", "Soep")
  cook_minutes: number;   // Bereidingstijd in minuten
  ingredients: string[];  // Lijst van ingrediënten (1 per regel in DB of array)
  steps: string[];        // Bereidingsstappen (1 per regel)
  created_at?: string;    // Aanmaakdatum
}