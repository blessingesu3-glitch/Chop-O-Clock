import { MEALS } from '@/lib/meals/catalogue';
import type { CheckIn, DinnerDecision, Meal, Preferences, ScoredMeal } from '@/lib/types';
import { ingredientKey } from '@/lib/recommendation/ingredients';
import { parseRestrictions, specificMeats } from '@/lib/recommendation/restrictions';

const canonical: Record<string, string> = {
  egg: 'egg', eggs: 'egg', nut: 'peanut', nuts: 'peanut', groundnut: 'peanut', groundnuts: 'peanut', peanuts: 'peanut',
  peanut: 'peanut', milk: 'dairy', cheese: 'dairy', lactose: 'dairy', dairy: 'dairy', gluten: 'gluten', wheat: 'wheat',
  fish: 'fish', seafood: 'seafood', shrimp: 'shellfish', prawn: 'shellfish', prawns: 'shellfish', shellfish: 'shellfish', soy: 'soy',
  onion: 'onions', onions: 'onions', tomato: 'tomatoes', tomatoes: 'tomatoes', pepper: 'pepper',
  vegetarian: 'vegetarian', vegan: 'vegan', 'no meat': 'vegetarian', 'gluten free': 'gluten-free', 'gluten-free': 'gluten-free',
};
const lower = (s: string) => s.trim().toLowerCase();
function token(s: string) { return canonical[lower(s)] || lower(s); }
export function isMealAllowed(meal: Meal, dislikes: string[]): boolean {
  const { rules } = parseRestrictions(dislikes);
  const diets = new Set(rules.flatMap((r) => (r.kind === 'diet' ? [r.value] : [])));
  const items = new Set(rules.flatMap((r) => (r.kind === 'item' ? [r.value] : [])));
  const noMeat = rules.some((r) => r.kind === 'meat');
  const avoidMeats = rules.flatMap((r) => (r.kind === 'specific-meat' ? [r.value] : []));
  for (const diet of diets) if (!meal.dietaryTags.includes(diet)) return false;
  const allIngredients = [...meal.ingredients, ...meal.optionalIngredients].map(token);
  const allAllergens = meal.allergens.map(token);
  for (const forbidden of items) {
    if (forbidden === 'seafood' && (allAllergens.includes('fish') || allAllergens.includes('shellfish'))) return false;
    if (allAllergens.includes(forbidden) || allIngredients.some((i) => i === forbidden || i.includes(forbidden))) return false;
  }
  // Prepared sauces, soups and seasonings can hide ingredients we can't verify.
  const ambiguous = [...meal.ingredients, ...meal.optionalIngredients].some((i) => /^(stew|egusi soup|okra soup|ewedu soup|cooked suya|noodles)$/i.test(i));
  // A specific meat (e.g. pork) only removes dishes known to contain it.
  if (avoidMeats.some((m) => (meal.meats || []).includes(m))) return false;
  // "Meat" in general: vegetarian dishes, plus plain fish dishes like a sardine sandwich.
  if (noMeat && !meal.dietaryTags.includes('vegetarian')) {
    const plainFish = !(meal.meats || []).length && allAllergens.includes('fish') && !ambiguous && meal.category !== 'buy';
    if (!plainFish) return false;
  }
  // With a known allergy/restriction, unverified food should not be recommended as safe.
  const safetyItems = ['peanut', 'fish', 'shellfish', 'dairy', 'egg', 'soy', 'wheat', 'gluten', 'seafood'];
  const strict = diets.size > 0 || noMeat || [...items].some((a) => safetyItems.includes(a));
  if (strict && (ambiguous || meal.category === 'buy')) return false;
  return true;
}
/** Never infer prepared leftovers, sauces or core ingredients from a saved pantry. */
// Spelling variants ("tomato", "egg", "leftover rice") resolve to the catalogue name; raw ≠ cooked.
const confirmedIngredient = ingredientKey;
const UTILITY_INGREDIENTS = new Set(['water']);

function effortFits(meal: Meal, checkin: CheckIn): boolean {
  if (checkin.energy === 'low' && (meal.activeMinutes > 10 || meal.cleanup > 1 || meal.minutes > 25)) return false;
  if (checkin.energy === 'medium' && (meal.activeMinutes > 23 || meal.minutes > 55)) return false;
  if (!meal.energy.includes(checkin.energy) && checkin.energy === 'low') return false;
  return true;
}
const pantryKnown = (checkin: CheckIn, confirmed: Set<string>) =>
  confirmed.size > 0 && checkin.pantryStatus !== 'unsure' && checkin.pantryStatus !== 'skipped';
const lacking = (meal: Meal, confirmed: Set<string>) =>
  meal.ingredients.filter(i => !confirmed.has(confirmedIngredient(i)) && !UTILITY_INGREDIENTS.has(confirmedIngredient(i)));

function realisticForEvening(meal: Meal, checkin: CheckIn, confirmed: Set<string>): boolean {
  if (meal.category === 'buy') return true;
  // Unknown pantry is not the same as an empty but confirmed pantry. In either
  // case, do not promise a cooking recipe that depends on unverified food.
  if (!pantryKnown(checkin, confirmed)) return false;
  if (lacking(meal, confirmed).length) return false;
  return effortFits(meal, checkin);
}

export interface NearMiss { meal: Meal; need: string }
/**
 * Home meals the person could make if they had ONE more item. Shown as a tip
 * ("Got tomatoes? Then jollof is possible"), never as a recommendation.
 */
export function nearMisses(checkin: CheckIn, prefs: Preferences, catalog: Meal[] = MEALS, limit = 2): NearMiss[] {
  const confirmed = new Set((checkin.ingredients || []).map(confirmedIngredient));
  if (!pantryKnown(checkin, confirmed)) return [];
  const seen = new Set<string>();
  return catalog
    .filter(m => m.category !== 'buy' && isMealAllowed(m, prefs.dislikes) && effortFits(m, checkin))
    .map(m => ({ meal: m, missing: lacking(m, confirmed), have: m.ingredients.filter(i => !UTILITY_INGREDIENTS.has(confirmedIngredient(i)) && confirmed.has(confirmedIngredient(i))).length }))
    .filter(x => x.missing.length === 1 && x.have >= 1)
    .sort((a, b) => b.have - a.have || (a.meal.category === 'quick' ? -1 : 0) - (b.meal.category === 'quick' ? -1 : 0) || a.meal.minutes - b.meal.minutes || a.meal.id.localeCompare(b.meal.id))
    .filter(x => { const k = confirmedIngredient(x.missing[0]); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, limit)
    .map(x => ({ meal: x.meal, need: x.missing[0] }));
}

function explanation(meal: Meal, checkin: CheckIn, missing: string[], prefs: Preferences): string {
  if (meal.category === 'buy') {
    const when = checkin.location === 'home' ? 'Check a familiar vendor or ordering service from home.'
      : checkin.location === 'work' ? 'You can decide what to pick up before leaving work.'
      : 'Consider picking up something ready-made on your way home.';
    const meats = specificMeats(prefs.dislikes);
    const ask = meats.length ? ` Ask the vendor to confirm there's no ${meats.join(' or ')}.` : '';
    return `${when} ${prefs.budget !== null ? `Confirm the price fits your ₦${prefs.budget.toLocaleString('en-NG')} budget.` : 'Confirm availability and price first.'}${ask}`;
  }
  const situation = checkin.location === 'home' ? 'You can start at home.'
    : checkin.location === 'work' ? 'You can prepare this after getting home.' : 'You can prepare this when you arrive.';
  const effort = checkin.energy === 'low' ? 'Very little active effort.' : checkin.energy === 'medium' ? 'A manageable amount of cooking.' : 'A good match for your cooking energy.';
  const ingredients = missing.length === 0 ? 'You confirmed all the required ingredients.'
    : missing.every(i => confirmedIngredient(i) === 'water') ? 'You confirmed the food; check you have clean water.'
    : `Check these items first: ${missing.join(', ')}.`;
  return `${situation} ${effort} ${ingredients}`;
}

/** Small, deterministic 0–5 nudge that changes from day to day (same answer all evening). */
export function dailyVariety(id: string, day = ''): number {
  let h = 2166136261;
  for (const ch of `${day}|${id}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 600) / 100;
}

export function scoreMeals(checkin: CheckIn, prefs: Preferences, history: DinnerDecision[], catalog: Meal[] = MEALS): ScoredMeal[] {
  const confirmed = new Set((checkin.ingredients || []).map(confirmedIngredient));
  const recentIds = [...history].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 7).map(d => d.mealId);
  return catalog
    .filter(meal => isMealAllowed(meal, prefs.dislikes) && realisticForEvening(meal, checkin, confirmed))
    .map(meal => {
      const available = meal.ingredients.filter(i => confirmed.has(confirmedIngredient(i)));
      const missing = meal.ingredients.filter(i => !confirmed.has(confirmedIngredient(i)));
      let score = 100;
      // Effort is an actual constraint first, then a ranking signal.
      const energyWeight = checkin.energy === 'low' ? 2.5 : checkin.energy === 'medium' ? 1.2 : 0.5;
      score -= meal.activeMinutes * energyWeight + meal.cleanup * (checkin.energy === 'low' ? 12 : 5);
      score -= meal.minutes * (checkin.energy === 'low' ? 0.85 : 0.3);
      if (meal.category === 'buy') {
        score += checkin.energy === 'low' ? 20 : checkin.energy === 'medium' ? 15 : -12;
        if (confirmed.size > 0 && checkin.energy === 'low') score -= 20;
        if (meal.id === 'buy-familiar' && confirmed.size === 0) score += 15;
        if (checkin.location === 'commute' || checkin.location === 'work') score += 18;
        if (checkin.location === 'home' && checkin.energy !== 'low' && confirmed.size) score -= 22;
        // Buy ideas otherwise tie; vary their order by day instead of alphabetically.
        score += dailyVariety(meal.id, checkin.localDate);
        if (confirmed.size > 0 && checkin.energy !== 'low') score -= 22;
      } else {
        score += meal.category === 'quick' ? 23 : checkin.energy === 'high' ? 18 : -6;
        score += Math.min(5, available.length) * 8;
        score -= missing.length * 9;
        if (meal.leftovers) score += 12; // only possible with confirmed cooked ingredients
        if (checkin.location === 'work') score -= 12;
      }
      if (prefs.favourites.some(f => f && (confirmedIngredient(meal.name).includes(confirmedIngredient(f)) || confirmedIngredient(f).includes(confirmedIngredient(meal.name))))) score += 18;
      const recentAt = recentIds.indexOf(meal.id);
      if (recentAt >= 0) score -= 75 - recentAt * 6;
      return {meal, score, available, missing, reason: explanation(meal,checkin,missing,prefs)};
    })
    .sort((a,b) => b.score - a.score || a.meal.id.localeCompare(b.meal.id));
}
export function pickRecommendations(ranked: ScoredMeal[], offset = 0, count = 3): ScoredMeal[] {
  if (!ranked.length) return [];
  const start = Math.max(0, offset) % ranked.length;
  const rotated = ranked.slice(start).concat(ranked.slice(0, start));
  const results: ScoredMeal[] = [rotated[0]];
  // Help people see a genuine alternative, not three nearly identical dishes.
  for (const candidate of rotated.slice(1)) {
    if (results.length >= count) break;
    if (!results.some((picked) => picked.meal.category === candidate.meal.category)) results.push(candidate);
  }
  for (const candidate of rotated.slice(1)) {
    if (results.length >= count) break;
    if (!results.some((picked) => picked.meal.id === candidate.meal.id)) results.push(candidate);
  }
  return results;
}
export function buyAlternative(ranked: ScoredMeal[]): ScoredMeal | undefined { return ranked.find((r) => r.meal.category === 'buy'); }
/** Ideas for "Give me another idea": skip what the recommendation screen already showed. */
export function moreIdeas(ranked: ScoredMeal[], alreadyShown: string[], count = 3): ScoredMeal[] {
  const fresh = ranked.filter((r) => !alreadyShown.includes(r.meal.id));
  return fresh.length ? pickRecommendations(fresh, 0, count) : [];
}
