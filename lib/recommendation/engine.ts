import { MEALS } from '@/lib/meals/catalogue';
import type { CheckIn, DinnerDecision, Meal, Preferences, ScoredMeal } from '@/lib/types';
import { ingredientKey, pantryItem } from '@/lib/recommendation/ingredients';
import { generateCombos } from '@/lib/meals/combos';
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
  const ambiguous = [...meal.ingredients, ...meal.optionalIngredients].some((i) => !!pantryItem(i)?.prepared || /^(stew|egusi soup|okra soup|ewedu soup|cooked suya|noodles)$/i.test(i));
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
// Salt, seasoning cubes, water and (unless the person says they're out) a little oil are assumed.
const BASICS = new Set(['water', 'salt', 'seasoning cubes']);
const isBasic = (item: string, checkin: CheckIn) => BASICS.has(confirmedIngredient(item)) || (!checkin.noOil && confirmedIngredient(item) === 'oil');
const UTILITY_INGREDIENTS = BASICS; // kept for the near-miss helper below

function effortFits(meal: Meal, checkin: CheckIn): boolean {
  // "No strength": little hands-on work and washing up; boiling time is fine because it's mostly waiting.
  if (checkin.energy === 'low' && (meal.activeMinutes > 10 || meal.cleanup > 2 || meal.minutes > 35)) return false;
  if (checkin.energy === 'medium' && (meal.activeMinutes > 23 || meal.minutes > 55)) return false;
  if (checkin.energy !== 'high' && meal.energy.length === 1 && meal.energy[0] === 'high') return false;
  return true;
}
const pantryKnown = (checkin: CheckIn, confirmed: Set<string>) =>
  confirmed.size > 0 && checkin.pantryStatus !== 'unsure' && checkin.pantryStatus !== 'skipped';
const lacking = (meal: Meal, confirmed: Set<string>, checkin?: CheckIn) =>
  meal.ingredients.filter(i => !confirmed.has(confirmedIngredient(i)) && !(checkin ? isBasic(i, checkin) : UTILITY_INGREDIENTS.has(confirmedIngredient(i))));

function realisticForEvening(meal: Meal, checkin: CheckIn, confirmed: Set<string>): boolean {
  if (meal.category === 'buy') return true;
  // Unknown pantry is not the same as an empty but confirmed pantry. In either
  // case, do not promise a cooking recipe that depends on unverified food.
  if (!pantryKnown(checkin, confirmed)) return false;
  if (lacking(meal, confirmed, checkin).length) return false;
  return effortFits(meal, checkin);
}

export interface NearMiss { meal: Meal; need: string }
/**
 * Home meals the person could make if they had ONE more item. Shown as a tip
 * ("Got tomatoes? Then jollof is possible"), never as a recommendation.
 */
/** Items most kitchens could get quickly, tried first for "one item away" tips. */
const EASY_TO_GET = ['Stew', 'Eggs', 'Tomatoes', 'Onions', 'Sardines', 'Bread', 'Milk', 'Corned beef', 'Tuna', 'Sausages', 'Cooked beans', 'Egusi soup', 'Moi moi'];

export function nearMisses(checkin: CheckIn, prefs: Preferences, catalog: Meal[] = MEALS, limit = 2): NearMiss[] {
  const confirmed = new Set((checkin.ingredients || []).map(confirmedIngredient));
  if (!pantryKnown(checkin, confirmed)) return [];
  const have = (m: Meal) => m.ingredients.filter(i => !isBasic(i, checkin) && confirmed.has(confirmedIngredient(i))).length;
  const ok = (m: Meal) => m.category !== 'buy' && !m.plain && isMealAllowed(m, prefs.dislikes) && effortFits(m, checkin);
  // Plates that one extra item would unlock: new combinations first, then hand-written recipes.
  const fromCombos = EASY_TO_GET.filter(item => !confirmed.has(confirmedIngredient(item))).flatMap(item =>
    generateCombos([...checkin.ingredients, item], { noOil: checkin.noOil })
      .filter(m => ok(m) && m.ingredients.some(i => confirmedIngredient(i) === confirmedIngredient(item)) && lacking(m, confirmed, checkin).length === 1)
      .map(m => ({ meal: m, need: item, have: have(m), rank: EASY_TO_GET.indexOf(item) })));
  const fromRecipes = catalog.filter(ok)
    .map(m => ({ meal: m, missing: lacking(m, confirmed, checkin), have: have(m) }))
    .filter(x => x.missing.length === 1 && x.have >= 1)
    .map(x => ({ meal: x.meal, need: x.missing[0], have: x.have, rank: EASY_TO_GET.includes(x.missing[0]) ? EASY_TO_GET.indexOf(x.missing[0]) : 50 }));
  const seen = new Set<string>();
  return [...fromCombos, ...fromRecipes]
    .filter(x => x.have >= 1)
    .sort((a, b) => b.have - a.have || a.rank - b.rank || (a.meal.category === 'quick' ? -1 : 0) - (b.meal.category === 'quick' ? -1 : 0) || a.meal.minutes - b.meal.minutes || a.meal.id.localeCompare(b.meal.id))
    .filter(x => { const k = confirmedIngredient(x.need); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, limit)
    .map(x => ({ meal: x.meal, need: x.need }));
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
  const used = meal.ingredients.filter(i => !missing.includes(i) && !isBasic(i, checkin)).map(i => i.toLowerCase());
  const list = used.length > 1 ? `${used.slice(0, -1).join(', ')} and ${used[used.length - 1]}` : used[0] ?? '';
  const madeFrom = list ? `Made from what you have: ${list}.` : '';
  const effort = meal.minutes <= 5 ? 'Ready in minutes.'
    : meal.activeMinutes <= meal.minutes / 2 ? `About ${meal.minutes} min, but only ${meal.activeMinutes} min of real work; the rest is waiting.`
    : `About ${meal.minutes} min of cooking.`;
  const when = checkin.location === 'home' ? '' : checkin.location === 'work' ? ' Start it when you get home.' : ' Start it when you arrive.';
  const extra = missing.length ? ` Check these items first: ${missing.join(', ')}.` : '';
  return `${madeFrom} ${effort}${when}${extra}`.trim();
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
  // Real plates built from what the person has, alongside the hand-written recipes.
  const combos = pantryKnown(checkin, confirmed) ? generateCombos(checkin.ingredients, { noOil: checkin.noOil }) : [];
  const scored = [...catalog, ...combos]
    .filter(meal => isMealAllowed(meal, prefs.dislikes) && realisticForEvening(meal, checkin, confirmed))
    .map(meal => {
      const available = meal.ingredients.filter(i => confirmed.has(confirmedIngredient(i)));
      const missing = meal.ingredients.filter(i => !confirmed.has(confirmedIngredient(i)) && !isBasic(i, checkin));
      let score = 100;
      // Effort is an actual constraint first, then a ranking signal.
      const energyWeight = checkin.energy === 'low' ? 2.5 : checkin.energy === 'medium' ? 1.2 : 0.5;
      score -= meal.activeMinutes * energyWeight + meal.cleanup * (checkin.energy === 'low' ? 10 : 4);
      score -= meal.minutes * (checkin.energy === 'low' ? 0.6 : 0.25);
      if (meal.category === 'buy') {
        // Only reached as a backup (see below). Prefer the familiar option, otherwise vary by day.
        if (meal.id === 'buy-familiar' && confirmed.size === 0) score += 6;
        score += dailyVariety(meal.id, checkin.localDate);
      } else {
        score += Math.min(4, available.length) * 10;          // uses more of what you have
        if (meal.plain) score -= 25;                          // a stopgap, not a full plate
        if (meal.leftovers) score += 10;                      // finish food before it spoils
        if (checkin.energy === 'high' && meal.category === 'cook' && !meal.plain) score += 8;
      }
      if (prefs.favourites.some(f => f && (confirmedIngredient(meal.name).includes(confirmedIngredient(f)) || confirmedIngredient(f).includes(confirmedIngredient(meal.name))))) score += 18;
      const recentAt = recentIds.indexOf(meal.id);
      if (recentAt >= 0) score -= 60 - recentAt * 6;
      return {meal, score, available, missing, reason: explanation(meal,checkin,missing,prefs)};
    });
  // Buying food is the backup: if anything can be made at home tonight, every home plate comes first.
  const canCook = scored.some(r => r.meal.category !== 'buy');
  return scored.sort((a,b) =>
    (canCook ? Number(a.meal.category === 'buy') - Number(b.meal.category === 'buy') : 0)
    || b.score - a.score || a.meal.id.localeCompare(b.meal.id));
}
export function pickRecommendations(ranked: ScoredMeal[], offset = 0, count = 3): ScoredMeal[] {
  if (!ranked.length) return [];
  const homeFirst = ranked[0].meal.category !== 'buy';
  // "More options" cycles through home plates only, while there are any.
  const pool = homeFirst ? ranked.filter((r) => r.meal.category !== 'buy') : ranked;
  const start = Math.max(0, offset) % pool.length;
  const rotated = pool.slice(start).concat(pool.slice(0, start));
  const results: ScoredMeal[] = [rotated[0]];
  const baseOf = (r: ScoredMeal) => r.meal.base ?? r.meal.id;
  const foodsOf = (r: ScoredMeal) => [...new Set(r.meal.ingredients.map(confirmedIngredient))].filter(i => !BASICS.has(i) && i !== 'oil').sort().join('|');
  const home = (c: ScoredMeal) => !homeFirst || c.meal.category !== 'buy';
  // Real alternatives: a different base first (not three spaghetti dishes), then a different set of foods,
  // and plain stopgaps only last. While home plates exist, never pad with buy options.
  const passes: ((c: ScoredMeal) => boolean)[] = [
    (c) => home(c) && !c.meal.plain && !results.some((p) => baseOf(p) === baseOf(c)),
    (c) => home(c) && !c.meal.plain && !results.some((p) => foodsOf(p) === foodsOf(c)),
    (c) => home(c) && !c.meal.plain && !results.some((p) => p.meal.id === c.meal.id), // e.g. chips & egg after boiled potatoes & egg
    (c) => home(c) && results.length < 2 && !results.some((p) => p.meal.id === c.meal.id), // plain stopgaps only if little else
  ];
  if (!homeFirst) passes.push((c) => !results.some((p) => p.meal.id === c.meal.id));
  for (const ok of passes) for (const candidate of rotated.slice(1)) {
    if (results.length >= count) break;
    if (ok(candidate) && !results.includes(candidate)) results.push(candidate);
  }
  return results;
}
export function buyAlternative(ranked: ScoredMeal[]): ScoredMeal | undefined { return ranked.find((r) => r.meal.category === 'buy'); }
/** Ideas for "Give me another idea": skip what the recommendation screen already showed. */
export function moreIdeas(ranked: ScoredMeal[], alreadyShown: string[], count = 3): ScoredMeal[] {
  const fresh = ranked.filter((r) => !alreadyShown.includes(r.meal.id));
  return fresh.length ? pickRecommendations(fresh, 0, count) : [];
}
