// src/types/recipe.ts

// Deze interface beschrijft de vaste structuur van één recept in onze app en in Supabase.
export interface Recipe {
  id: string;             // Unieke sleutel van het recept in de database
  title: string;          // Naam van het gerecht (bijv. "Pasta pesto")
  category: string;       // Categorie waar het gerecht onder valt (bijv. "Pasta", "Ontbijt")
  cook_minutes: number;   // Bereidingstijd in minuten
  ingredients: string[];  // Lijst met ingrediënten (elk ingrediënt is één tekstregel)
  steps: string[];        // Lijst met bereidingsstappen in volgorde
  created_at?: string;    // Optionele aanmaakdatum die Supabase automatisch invult
  image_url: string;      // Publieke URL naar de foto van het recept in Supabase Storage
}
