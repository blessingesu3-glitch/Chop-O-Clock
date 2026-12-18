export type Category = 'quick' | 'cook' | 'buy';
export type Energy = 'low' | 'medium' | 'high';
export type Location = 'commute' | 'home' | 'work';
export type DietTag = 'vegetarian' | 'vegan' | 'gluten-free';
export interface Meal {
  id: string;
  name: string;
  category: Category;
  emoji: string;
  minutes: number;
  activeMinutes: number;
  cleanup: 0 | 1 | 2 | 3;
  method: string;
  ingredients: string[];
  optionalIngredients: string[];
  steps: string[];
  energy: Energy[];
  leftovers: boolean;
  allergens: string[];
  dietaryTags: DietTag[];
  note?: string;
  equipment?: string[];
  suitableSituations?: Location[];
  /** Meats the dish is known to contain (e.g. suya → beef). Empty = none declared. */
  meats?: string[];
  /** Main starch of the plate (rice, spaghetti, yam…), used to keep suggestions varied. */
  base?: string;
  /** A plain, single-item stopgap (e.g. plain boiled potatoes) rather than a full plate. */
  plain?: boolean;
}
export interface Preferences {
  name: string;
  closingTime: string;
  workdays: number[]; // ISO day of week: Mon 1..Sun 7
  budget: number | null;
  dislikes: string[]; // Free text of ingredients, allergens, or diet rules
  favourites: string[];
  usualIngredients: string[]; // Suggestions only: never presumed available
  remindersEnabled: boolean;
  timezone: string;
  updatedAt: string;
}
export type PantryStatus = 'confirmed' | 'unsure' | 'skipped';
export interface CheckIn { energy: Energy; location: Location; ingredients: string[]; pantryStatus?: PantryStatus; localDate?: string; /** Usually oil is assumed; true when the person says they're out. */ noOil?: boolean; }
export interface DinnerDecision { id: string; mealId: string; localDate: string; createdAt: string; checkIn: CheckIn; }
export interface AppData { onboarded: boolean; preferences: Preferences; decisions: DinnerDecision[]; lastCheckIn: CheckIn | null; /** Account that owns this device copy; prevents merging someone else's data on a shared phone. */ ownerId?: string; }
export interface ScoredMeal { meal: Meal; score: number; available: string[]; missing: string[]; reason: string; }
export const INGREDIENTS = ['Rice', 'Eggs', 'Bread', 'Noodles', 'Stew', 'Dry beans', 'Yam', 'Plantain', 'Garri', 'Pasta', 'Potatoes', 'Vegetables', 'Tomatoes', 'Onions', 'Fish', 'Chicken', 'Oats', 'Milk', 'Pepper', 'Palm oil', 'Oil', 'Water', 'Cooked rice', 'Cooked beans', 'Cooked yam', 'Egusi soup', 'Okra soup', 'Ewedu soup'];
export const DAYS = [{ id: 1, short: 'M', name: 'Mon' }, { id: 2, short: 'T', name: 'Tue' }, { id: 3, short: 'W', name: 'Wed' }, { id: 4, short: 'T', name: 'Thu' }, { id: 5, short: 'F', name: 'Fri' }, { id: 6, short: 'S', name: 'Sat' }, { id: 7, short: 'S', name: 'Sun' }];
export const defaultPreferences: Preferences = { name: '', closingTime: '17:00', workdays: [1, 2, 3, 4, 5], budget: null, dislikes: [], favourites: [], usualIngredients: [], remindersEnabled: false, timezone: 'Africa/Lagos', updatedAt: new Date(0).toISOString() };
export const initialData: AppData = { onboarded: false, preferences: defaultPreferences, decisions: [], lastCheckIn: null };
export function localDay(timezone = 'Africa/Lagos', date = new Date()): string { return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date); }
export function newId(): string { return crypto.randomUUID(); }
