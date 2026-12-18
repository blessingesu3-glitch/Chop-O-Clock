/**
 * The Chop O'Clock pantry: what we ask "wetin you get?" about.
 *
 * Rules:
 * - Only map words that mean the SAME food. Never map raw to prepared ("egusi" seeds are not
 *   egusi soup, "rice" is not cooked rice, "garri" is not eba). Ambiguous words such as plain
 *   "beans" stay unmapped so nothing is assumed.
 * - Salt, seasoning cubes, a little cooking oil and water are assumed in every kitchen
 *   (the person can say they're out of oil).
 */

export type Diet = 'vegan' | 'vegetarian' | 'regular';
export interface PantryItem {
  name: string;
  emoji: string;
  diet: Diet;
  /** Prepared food whose exact contents we can't verify (stews, soups, leftovers). */
  prepared?: boolean;
  /** Meats it is likely to contain, for "no pork"/"no beef" style restrictions. */
  meats?: string[];
}
export type IngredientGroup = { id: string; title: string; folded?: boolean; items: string[] };

const P = (name: string, emoji: string, diet: Diet, extra: Partial<PantryItem> = {}): PantryItem => ({ name, emoji, diet, ...extra });

export const PANTRY: PantryItem[] = [
  // Staples (need cooking)
  P('Rice', '🍚', 'vegan'), P('Spaghetti', '🍝', 'vegan'), P('Macaroni', '🍝', 'vegan'), P('Noodles', '🍜', 'regular'),
  P('Yam', '🍠', 'vegan'), P('Potatoes', '🥔', 'vegan'), P('Sweet potatoes', '🍠', 'vegan'), P('Plantain', '🍌', 'vegan'),
  P('Bread', '🍞', 'vegetarian'), P('Dry beans', '🫘', 'vegan'),
  // Swallow
  P('Garri', '🥣', 'vegan'), P('Semovita', '🥣', 'vegan'), P('Poundo yam', '🥣', 'vegan'), P('Amala flour', '🥣', 'vegan'), P('Wheat meal', '🥣', 'vegan'),
  // Eggs & protein
  P('Eggs', '🥚', 'vegetarian'), P('Sardines', '🐟', 'regular'), P('Tuna', '🐟', 'regular'), P('Corned beef', '🥫', 'regular', { meats: ['beef'] }),
  P('Sausages', '🌭', 'regular', { meats: ['beef', 'pork', 'chicken'] }), P('Cooked chicken', '🍗', 'regular', { meats: ['chicken'] }),
  P('Cooked meat', '🥩', 'regular', { meats: ['beef', 'goat', 'pork'], prepared: true }), P('Fried fish', '🐟', 'regular'),
  P('Groundnuts', '🥜', 'vegan'), P('Milk', '🥛', 'vegetarian'),
  // Stew & soups (already cooked)
  P('Stew', '🥘', 'regular', { prepared: true }), P('Egusi soup', '🍲', 'regular', { prepared: true }), P('Ogbono soup', '🍲', 'regular', { prepared: true }),
  P('Okra soup', '🍲', 'regular', { prepared: true }), P('Efo riro', '🥬', 'regular', { prepared: true }), P('Ewedu soup', '🍲', 'regular', { prepared: true }),
  P('Vegetable soup', '🥬', 'regular', { prepared: true }), P('Pepper soup', '🍲', 'regular', { prepared: true }),
  // Leftovers
  P('Cooked rice', '🍚', 'vegan'), P('Jollof rice', '🍛', 'regular', { prepared: true }), P('Fried rice', '🍛', 'regular', { prepared: true }),
  P('Cooked beans', '🫘', 'vegan'), P('Beans porridge', '🫘', 'regular', { prepared: true }), P('Cooked yam', '🍠', 'vegan'),
  P('Moi moi', '🫓', 'regular', { prepared: true }),
  // Cooking basics (oil, salt, seasoning and water are assumed)
  P('Tomatoes', '🍅', 'vegan'), P('Onions', '🧅', 'vegan'), P('Pepper', '🌶️', 'vegan'), P('Palm oil', '🫗', 'vegan'),
  P('Vegetables', '🥬', 'vegan'), P('Crayfish', '🦐', 'regular'),
  // Breakfast & drinks
  P('Oats', '🥣', 'vegan'), P('Pap', '🥣', 'vegan'), P('Custard', '🥣', 'vegetarian'), P('Cornflakes', '🥣', 'vegetarian'),
  P('Tea', '☕', 'vegan'), P('Sugar', '🍬', 'vegan'), P('Banana', '🍌', 'vegan'),
  // Not shown as chips, but used by recipes / typed
  P('Coconut milk', '🥥', 'vegan'), P('Cooked suya', '🍢', 'regular', { meats: ['beef'], prepared: true }),
];

export const INGREDIENT_GROUPS: IngredientGroup[] = [
  { id: 'staples', title: 'Staples', items: ['Rice', 'Spaghetti', 'Macaroni', 'Noodles', 'Yam', 'Potatoes', 'Sweet potatoes', 'Plantain', 'Bread', 'Dry beans'] },
  { id: 'swallow', title: 'Swallow', items: ['Garri', 'Semovita', 'Poundo yam', 'Amala flour', 'Wheat meal'] },
  { id: 'protein', title: 'Eggs & protein', items: ['Eggs', 'Sardines', 'Tuna', 'Corned beef', 'Sausages', 'Cooked chicken', 'Cooked meat', 'Fried fish', 'Groundnuts', 'Milk'] },
  { id: 'stews', title: 'Stew & soups (already cooked)', items: ['Stew', 'Egusi soup', 'Ogbono soup', 'Okra soup', 'Efo riro', 'Ewedu soup', 'Vegetable soup', 'Pepper soup'] },
  { id: 'cooked', title: 'Leftovers', folded: true, items: ['Cooked rice', 'Jollof rice', 'Fried rice', 'Cooked beans', 'Beans porridge', 'Cooked yam', 'Moi moi'] },
  { id: 'basics', title: 'Cooking extras', items: ['Tomatoes', 'Onions', 'Pepper', 'Palm oil', 'Vegetables'] },
  { id: 'breakfast', title: 'Breakfast & drinks', folded: true, items: ['Oats', 'Pap', 'Custard', 'Cornflakes', 'Milk', 'Tea', 'Sugar', 'Banana'] },
];

export const INGREDIENT_EMOJI: Record<string, string> = Object.fromEntries(PANTRY.map((p) => [p.name, p.emoji]));

/** Always assumed to be in the kitchen. Oil can be switched off with "I'm out of oil". */
export const ASSUMED_BASICS = ['Water', 'Oil', 'Salt', 'Seasoning cubes'];

/** Alternative spellings → canonical name. */
const ALIASES: Record<string, string> = {
  // staples
  'white rice': 'Rice', 'uncooked rice': 'Rice', 'raw rice': 'Rice', 'ofada rice': 'Rice', 'basmati rice': 'Rice',
  pasta: 'Spaghetti', spag: 'Spaghetti', 'spagetti': 'Spaghetti', macaroni: 'Macaroni', maccaroni: 'Macaroni',
  indomie: 'Noodles', 'instant noodles': 'Noodles', noodle: 'Noodles', 'golden penny noodles': 'Noodles',
  yams: 'Yam', 'raw yam': 'Yam', plantains: 'Plantain', 'unripe plantain': 'Plantain', 'ripe plantain': 'Plantain',
  potato: 'Potatoes', 'irish potato': 'Potatoes', 'irish potatoes': 'Potatoes', 'sweet potato': 'Sweet potatoes',
  loaf: 'Bread', 'sliced bread': 'Bread', 'agege bread': 'Bread', 'raw beans': 'Dry beans', 'uncooked beans': 'Dry beans',
  'honey beans': 'Dry beans', 'oloyin beans': 'Dry beans', 'black eyed beans': 'Dry beans',
  // swallow
  gari: 'Garri', semo: 'Semovita', semolina: 'Semovita', poundo: 'Poundo yam', 'pounded yam': 'Poundo yam', 'pounded yam flour': 'Poundo yam',
  amala: 'Amala flour', elubo: 'Amala flour', 'yam flour': 'Amala flour', wheat: 'Wheat meal', 'wheat flour': 'Wheat meal',
  // protein
  egg: 'Eggs', sardine: 'Sardines', 'tinned sardines': 'Sardines', 'canned tuna': 'Tuna', 'tinned tuna': 'Tuna',
  'corn beef': 'Corned beef', 'corned-beef': 'Corned beef', sausage: 'Sausages', 'hot dog': 'Sausages', 'hotdog': 'Sausages', 'gala': 'Sausages',
  'fried chicken': 'Cooked chicken', 'leftover chicken': 'Cooked chicken', 'boiled meat': 'Cooked meat', 'fried meat': 'Cooked meat',
  'leftover meat': 'Cooked meat', 'cooked beef': 'Cooked meat', 'titus': 'Fried fish', 'fried titus': 'Fried fish', 'cooked fish': 'Fried fish',
  groundnut: 'Groundnuts', peanut: 'Groundnuts', peanuts: 'Groundnuts', 'evaporated milk': 'Milk', 'powdered milk': 'Milk', 'peak milk': 'Milk',
  // stews & soups
  'tomato stew': 'Stew', 'leftover stew': 'Stew', 'red stew': 'Stew', 'chicken stew': 'Stew', 'beef stew': 'Stew', 'fish stew': 'Stew', 'ayamase': 'Stew',
  'egusi stew': 'Egusi soup', 'cooked egusi': 'Egusi soup', 'leftover egusi': 'Egusi soup', 'ogbono': 'Ogbono soup', 'draw soup': 'Ogbono soup',
  'okro soup': 'Okra soup', 'cooked okra': 'Okra soup', 'leftover okra': 'Okra soup', 'efo': 'Efo riro', 'efo riro soup': 'Efo riro',
  ewedu: 'Ewedu soup', 'edikang ikong': 'Vegetable soup', 'edikaikong': 'Vegetable soup', 'afang': 'Vegetable soup', 'afang soup': 'Vegetable soup',
  'goat meat pepper soup': 'Pepper soup', 'catfish pepper soup': 'Pepper soup', 'pepper-soup': 'Pepper soup',
  // leftovers
  'leftover rice': 'Cooked rice', 'left over rice': 'Cooked rice', 'boiled rice': 'Cooked rice', 'white rice leftover': 'Cooked rice',
  'jollof': 'Jollof rice', 'leftover jollof': 'Jollof rice', 'leftover fried rice': 'Fried rice',
  'leftover beans': 'Cooked beans', 'left over beans': 'Cooked beans', 'boiled beans': 'Cooked beans', 'ewa agoyin': 'Cooked beans',
  'beans pottage': 'Beans porridge', 'porridge beans': 'Beans porridge', 'leftover yam': 'Cooked yam', 'boiled yam': 'Cooked yam',
  'moimoi': 'Moi moi', 'moin moin': 'Moi moi', 'moi-moi': 'Moi moi',
  // basics
  tomato: 'Tomatoes', 'fresh tomatoes': 'Tomatoes', 'tomato paste': 'Tomatoes', 'tin tomato': 'Tomatoes', onion: 'Onions',
  peppers: 'Pepper', 'scotch bonnet': 'Pepper', 'ata rodo': 'Pepper', tatashe: 'Pepper', 'red oil': 'Palm oil',
  vegetable: 'Vegetables', veggies: 'Vegetables', veg: 'Vegetables', ugu: 'Vegetables', spinach: 'Vegetables', carrot: 'Vegetables',
  carrots: 'Vegetables', cabbage: 'Vegetables', 'green beans': 'Vegetables', 'green pepper': 'Vegetables',
  // breakfast
  oat: 'Oats', 'quaker oats': 'Oats', ogi: 'Pap', akamu: 'Pap', 'corn flakes': 'Cornflakes', 'tea bag': 'Tea', 'tea bags': 'Tea',
  bananas: 'Banana', 'coconut cream': 'Coconut milk', suya: 'Cooked suya',
  // assumed basics typed anyway
  'vegetable oil': 'Oil', 'groundnut oil': 'Oil', 'cooking oil': 'Oil', maggi: 'Seasoning cubes', knorr: 'Seasoning cubes', 'seasoning': 'Seasoning cubes',
};

const clean = (s: string) => s.trim().toLocaleLowerCase('en-US').replace(/\s+/g, ' ');

const CANONICAL = new Map<string, string>();
for (const item of PANTRY) CANONICAL.set(clean(item.name), item.name);
for (const extra of [...ASSUMED_BASICS, 'Pasta', 'Pap mix']) CANONICAL.set(clean(extra), extra);
CANONICAL.set('pasta', 'Spaghetti'); CANONICAL.set('pap mix', 'Pap');

/** Canonical display name for a typed or chip ingredient; unknown text is returned tidied, never guessed. */
export function canonicalIngredient(input: string): string {
  const key = clean(input);
  if (!key) return '';
  return CANONICAL.get(key) ?? ALIASES[key] ?? input.trim().replace(/\s+/g, ' ');
}

/** Comparison key: two ingredients are the same food when their keys match. */
export const ingredientKey = (input: string) => clean(canonicalIngredient(input));

/** True when the name is part of the shared vocabulary. */
export const isKnownIngredient = (input: string) => CANONICAL.has(ingredientKey(input));

export const pantryItem = (name: string): PantryItem | undefined => PANTRY.find((p) => ingredientKey(p.name) === ingredientKey(name));

/** Chip search: matches names and common spellings ("semo", "indomie", "ogbono"). */
export function searchPantry(query: string): string[] {
  const q = clean(query);
  if (!q) return [];
  const hits = new Set<string>();
  for (const g of INGREDIENT_GROUPS) for (const item of g.items) if (clean(item).includes(q)) hits.add(item);
  for (const [alias, name] of Object.entries(ALIASES)) if (alias.includes(q) && INGREDIENT_GROUPS.some((g) => g.items.includes(name))) hits.add(name);
  return [...hits];
}
