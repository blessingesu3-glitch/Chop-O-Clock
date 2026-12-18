/**
 * One shared ingredient vocabulary for the check-in chips, typed ingredients
 * and the recommendation engine.
 *
 * Rule: only map words that mean the SAME food. Never map a raw ingredient to a
 * prepared dish ("egusi" seeds are not egusi soup, "okra" is not okra soup,
 * "rice" is not cooked rice, "garri" is not eba). Ambiguous words such as plain
 * "beans" stay unmapped so nothing is assumed.
 */

export type IngredientGroup = { id: string; title: string; items: string[] };

export const INGREDIENT_GROUPS: IngredientGroup[] = [
  { id: 'staples', title: 'Staples', items: ['Rice', 'Garri', 'Yam', 'Plantain', 'Potatoes', 'Pasta', 'Noodles', 'Bread', 'Dry beans', 'Oats'] },
  { id: 'protein', title: 'Eggs, protein & milk', items: ['Eggs', 'Sardines', 'Tuna', 'Groundnuts', 'Milk'] },
  { id: 'basics', title: 'Cooking basics', items: ['Tomatoes', 'Onions', 'Pepper', 'Oil', 'Palm oil', 'Vegetables', 'Water'] },
  { id: 'cooked', title: 'Already cooked', items: ['Cooked rice', 'Cooked beans', 'Cooked yam', 'Stew', 'Egusi soup', 'Okra soup', 'Ewedu soup'] },
];

export const INGREDIENT_EMOJI: Record<string, string> = {
  Rice: '🍚', Garri: '🥣', Yam: '🍠', Plantain: '🍌', Potatoes: '🥔', Pasta: '🍝', Noodles: '🍜', Bread: '🍞',
  'Dry beans': '🫘', Oats: '🥣', Eggs: '🥚', Sardines: '🐟', Tuna: '🐟', Groundnuts: '🥜', Milk: '🥛',
  Tomatoes: '🍅', Onions: '🧅', Pepper: '🌶️', Oil: '🫗', 'Palm oil': '🫗', Vegetables: '🥬', Water: '💧',
  'Cooked rice': '🍚', 'Cooked beans': '🫘', 'Cooked yam': '🍠', Stew: '🥘', 'Egusi soup': '🍲', 'Okra soup': '🍲', 'Ewedu soup': '🍲',
};

/** Alternative spellings → canonical name used by the meal catalogue. */
const ALIASES: Record<string, string> = {
  // staples
  'white rice': 'Rice', 'uncooked rice': 'Rice', 'raw rice': 'Rice', 'gari': 'Garri',
  'yams': 'Yam', 'raw yam': 'Yam', 'plantains': 'Plantain', 'unripe plantain': 'Plantain', 'ripe plantain': 'Plantain',
  'potato': 'Potatoes', 'irish potato': 'Potatoes', 'irish potatoes': 'Potatoes',
  'spaghetti': 'Pasta', 'macaroni': 'Pasta', 'indomie': 'Noodles', 'instant noodles': 'Noodles', 'noodle': 'Noodles',
  'loaf': 'Bread', 'sliced bread': 'Bread', 'raw beans': 'Dry beans', 'uncooked beans': 'Dry beans', 'oat': 'Oats', 'quaker oats': 'Oats',
  'pap': 'Pap mix', 'ogi': 'Pap mix', 'akamu': 'Pap mix',
  'amala': 'Amala flour', 'elubo': 'Amala flour', 'yam flour': 'Amala flour',
  // protein & milk
  'egg': 'Eggs', 'sardine': 'Sardines', 'tinned sardines': 'Sardines', 'canned tuna': 'Tuna', 'tinned tuna': 'Tuna',
  'groundnut': 'Groundnuts', 'peanut': 'Groundnuts', 'peanuts': 'Groundnuts',
  'evaporated milk': 'Milk', 'powdered milk': 'Milk', 'peak milk': 'Milk',
  // basics
  'tomato': 'Tomatoes', 'fresh tomatoes': 'Tomatoes', 'onion': 'Onions', 'peppers': 'Pepper', 'scotch bonnet': 'Pepper',
  'ata rodo': 'Pepper', 'tatashe': 'Pepper', 'vegetable oil': 'Oil', 'groundnut oil': 'Oil', 'cooking oil': 'Oil',
  'red oil': 'Palm oil', 'vegetable': 'Vegetables', 'veggies': 'Vegetables', 'veg': 'Vegetables', 'ugu': 'Vegetables',
  'spinach': 'Vegetables', 'efo': 'Vegetables', 'carrot': 'Vegetables', 'carrots': 'Vegetables', 'cabbage': 'Vegetables', 'green beans': 'Vegetables',
  'tea bag': 'Tea', 'tea bags': 'Tea', 'coconut cream': 'Coconut milk',
  // already cooked
  'leftover rice': 'Cooked rice', 'left over rice': 'Cooked rice', 'boiled rice': 'Cooked rice',
  'leftover beans': 'Cooked beans', 'left over beans': 'Cooked beans', 'boiled beans': 'Cooked beans',
  'leftover yam': 'Cooked yam', 'boiled yam': 'Cooked yam', 'tomato stew': 'Stew', 'leftover stew': 'Stew', 'red stew': 'Stew',
  'egusi stew': 'Egusi soup', 'cooked egusi': 'Egusi soup', 'leftover egusi': 'Egusi soup', 'egusi soup leftover': 'Egusi soup',
  'okro soup': 'Okra soup', 'cooked okra': 'Okra soup', 'leftover okra': 'Okra soup', 'ewedu': 'Ewedu soup', 'suya': 'Cooked suya',
};

const clean = (s: string) => s.trim().toLocaleLowerCase('en-US').replace(/\s+/g, ' ');

const CANONICAL = new Map<string, string>();
for (const group of INGREDIENT_GROUPS) for (const item of group.items) CANONICAL.set(clean(item), item);
for (const extra of ['Pap mix', 'Amala flour', 'Tea', 'Coconut milk', 'Cooked suya', 'Sugar', 'Banana']) CANONICAL.set(clean(extra), extra);

/** Canonical display name for a typed or chip ingredient; unknown text is returned tidied, never guessed. */
export function canonicalIngredient(input: string): string {
  const key = clean(input);
  if (!key) return '';
  return CANONICAL.get(key) ?? ALIASES[key] ?? input.trim().replace(/\s+/g, ' ');
}

/** Comparison key: two ingredients are the same food when their keys match. */
export const ingredientKey = (input: string) => clean(canonicalIngredient(input));

/** True when the name is part of the shared vocabulary (helps the UI say "we know this one"). */
export const isKnownIngredient = (input: string) => CANONICAL.has(ingredientKey(input));
