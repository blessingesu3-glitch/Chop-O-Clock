import { MEALS } from '@/lib/meals/catalogue';

/**
 * Turns the free-text "Foods you avoid" list into rules the engine can apply,
 * and tells the person which words we could NOT check (so nothing is silently ignored).
 */

const ALIASES: Record<string, string> = {
  egg: 'egg', eggs: 'egg', nut: 'peanut', nuts: 'peanut', groundnut: 'peanut', groundnuts: 'peanut', peanuts: 'peanut',
  peanut: 'peanut', milk: 'dairy', cheese: 'dairy', lactose: 'dairy', dairy: 'dairy', gluten: 'gluten', wheat: 'wheat',
  fish: 'fish', seafood: 'seafood', shrimp: 'shellfish', prawn: 'shellfish', prawns: 'shellfish', crayfish: 'shellfish', shellfish: 'shellfish',
  soy: 'soy', soya: 'soy', onion: 'onions', onions: 'onions', tomato: 'tomatoes', tomatoes: 'tomatoes', pepper: 'pepper',
  vegetarian: 'vegetarian', vegan: 'vegan', 'gluten free': 'gluten-free', 'gluten-free': 'gluten-free',
};

/** Any meat at all. Fish is still allowed (add "fish" or "vegetarian" to exclude it too). */
const GENERIC_MEAT = new Set(['meat', 'meats', 'red meat', 'animal meat', 'flesh']);
/** A specific meat: blocks dishes known to contain it, without removing everything else. */
const SPECIFIC_MEAT: Record<string, string> = {
  beef: 'beef', cow: 'beef', 'cow meat': 'beef', ponmo: 'beef', kpomo: 'beef', shaki: 'beef',
  pork: 'pork', pig: 'pork', bacon: 'pork', ham: 'pork',
  chicken: 'chicken', goat: 'goat', 'goat meat': 'goat', turkey: 'turkey', lamb: 'lamb', mutton: 'lamb', ram: 'lamb',
};

export type Rule =
  | { kind: 'diet'; value: 'vegan' | 'vegetarian' | 'gluten-free' }
  | { kind: 'meat' }
  | { kind: 'specific-meat'; value: string }
  | { kind: 'item'; value: string }; // allergen or ingredient word

const PREFIX = /^(no|avoid|don'?t eat|do not eat|not|without|allergic to|allergy to|allergy|allergies)\s+/;
const clean = (s: string) => s.trim().toLocaleLowerCase('en-US').replace(/\s+/g, ' ').replace(PREFIX, '').trim();

function knownWord(word: string): boolean {
  return MEALS.some((m) => [...m.ingredients, ...m.optionalIngredients, ...m.allergens].some((i) => i.toLowerCase().includes(word)));
}

/** One rule per comma-separated entry, or null when we can't check that word. */
export function parseRestriction(raw: string): Rule | null {
  const word = clean(raw);
  if (!word) return null;
  if (word === 'meat' || GENERIC_MEAT.has(word)) return { kind: 'meat' };
  if (SPECIFIC_MEAT[word]) return { kind: 'specific-meat', value: SPECIFIC_MEAT[word] };
  const alias = ALIASES[word];
  if (alias === 'vegan' || alias === 'vegetarian' || alias === 'gluten-free') return { kind: 'diet', value: alias };
  if (alias) return { kind: 'item', value: alias };
  if (word.length >= 3 && knownWord(word)) return { kind: 'item', value: word };
  return null;
}

export function parseRestrictions(dislikes: string[]): { rules: Rule[]; unknown: string[] } {
  const rules: Rule[] = []; const unknown: string[] = [];
  for (const entry of dislikes.flatMap((d) => d.split(/[,;]+/)).map((d) => d.trim()).filter(Boolean)) {
    const rule = parseRestriction(entry);
    if (rule) rules.push(rule); else unknown.push(entry);
  }
  return { rules, unknown };
}

const LABEL: Record<string, string> = { peanut: 'groundnuts', dairy: 'milk & dairy', egg: 'eggs', shellfish: 'shellfish & crayfish' };
/** Plain-English summary for the Preferences screen. */
export function describeRestrictions(dislikes: string[]): { understood: string[]; unknown: string[] } {
  const { rules, unknown } = parseRestrictions(dislikes);
  const understood = [...new Set(rules.map((r) =>
    r.kind === 'meat' ? 'all meat (fish still allowed)' : r.kind === 'specific-meat' ? r.value : r.kind === 'diet' ? r.value : LABEL[r.value] ?? r.value))];
  return { understood, unknown };
}

/** Meats to remind the vendor about on buy-food suggestions. */
export const specificMeats = (dislikes: string[]) =>
  [...new Set(parseRestrictions(dislikes).rules.flatMap((r) => (r.kind === 'specific-meat' ? [r.value] : [])))];
