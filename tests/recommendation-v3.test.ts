import { describe, expect, it } from 'vitest';
import { MEALS } from '../lib/meals/catalogue';
import { BASES, TOPPINGS } from '../lib/meals/combos';
import { dailyVariety, moreIdeas, nearMisses, pickRecommendations, scoreMeals } from '../lib/recommendation/engine';
import { INGREDIENT_GROUPS, canonicalIngredient, ingredientKey } from '../lib/recommendation/ingredients';
import { defaultPreferences } from '../lib/types';
import type { CheckIn, Energy, Location } from '../lib/types';

const check = (ingredients: string[], energy: Energy = 'medium', location: Location = 'home', localDate = '2026-12-18'): CheckIn =>
  ({ ingredients, energy, location, pantryStatus: ingredients.length ? 'confirmed' : 'skipped', localDate });
const ids = (c: CheckIn) => scoreMeals(c, defaultPreferences, []).map(r => r.meal.id);
const CHIPS = INGREDIENT_GROUPS.flatMap(g => g.items);

describe('ingredient vocabulary', () => {
  it('maps spelling variants to the catalogue name', () => {
    expect(canonicalIngredient('tomato')).toBe('Tomatoes');
    expect(canonicalIngredient(' EGG ')).toBe('Eggs');
    expect(canonicalIngredient('gari')).toBe('Garri');
    expect(canonicalIngredient('leftover rice')).toBe('Cooked rice');
    expect(canonicalIngredient('indomie')).toBe('Noodles');
  });
  it('never turns a raw ingredient into a prepared dish', () => {
    expect(ingredientKey('egusi')).not.toBe(ingredientKey('Egusi soup'));
    expect(ingredientKey('okra')).not.toBe(ingredientKey('Okra soup'));
    expect(ingredientKey('rice')).not.toBe(ingredientKey('Cooked rice'));
    expect(ingredientKey('garri')).not.toBe(ingredientKey('eba'));
    expect(ingredientKey('sweet potato')).not.toBe(ingredientKey('Potatoes'));
    expect(canonicalIngredient('beans')).toBe('beans'); // ambiguous: raw or cooked? assume neither
  });
  it('every chip is used by a recipe or a combination (no dead chips)', () => {
    const used = new Set([...MEALS.flatMap(m => [...m.ingredients, ...m.optionalIngredients]), ...BASES.map(b => b.item), ...TOPPINGS.flatMap(t => t.items)].map(ingredientKey));
    expect(CHIPS.filter(c => !used.has(ingredientKey(c)))).toEqual([]);
  });
});

describe('recommendation regressions', () => {
  it('garri + potatoes never produces eba + egusi/okra, typed or tapped, any energy or place', () => {
    for (const pantry of [['Garri', 'Potatoes'], ['gari', 'potato'], ['Garri', 'Potatoes', 'egusi', 'okra', 'Water']])
      for (const energy of ['low', 'medium', 'high'] as const)
        for (const location of ['home', 'commute', 'work'] as const) {
          const r = ids(check(pantry, energy, location));
          expect(r).not.toContain('eba-egusi');
          expect(r).not.toContain('eba-okra');
        }
  });
  it('typed spellings unlock meals that need them', () => {
    expect(ids(check(['rice', 'tomato', 'pepper', 'onion', 'vegetable oil'], 'high'))).toContain('jollof-rice');
    expect(ids(check(['Garri', 'Water', 'egusi soup'], 'medium'))).toContain('eba-egusi');
  });
  it('every hand-written recipe can be reached from the chips alone', () => {
    const reachable = (id: string) => {
      const meal = MEALS.find(m => m.id === id)!;
      return ids(check(meal.ingredients.map(canonicalIngredient), 'high')).includes(id);
    };
    const unreachable = MEALS.filter(m => m.category !== 'buy')
      .filter(m => m.ingredients.some(i => !CHIPS.some(c => ingredientKey(c) === ingredientKey(i)) && !['water', 'oil'].includes(ingredientKey(i))) || !reachable(m.id))
      .map(m => m.id);
    // Only recipes whose key item is genuinely niche (coconut milk, suya) need typing.
    expect(unreachable.sort()).toEqual(['coconut-rice', 'indomie-suya']);
  });
  it('every staple or swallow chip leads to a real plate with stew, soup or an egg', () => {
    const bases = INGREDIENT_GROUPS.filter(g => g.id === 'staples' || g.id === 'swallow').flatMap(g => g.items).filter(i => i !== 'Dry beans');
    for (const b of bases) {
      const plates = scoreMeals(check([b, 'Stew', 'Eggs', 'Egusi soup'], 'high'), defaultPreferences, []).filter(r => r.meal.category !== 'buy' && !r.meal.plain);
      expect(plates.length, b).toBeGreaterThan(0);
    }
  });
  it('sweep: no cooked meal ever relies on an unconfirmed ingredient', () => {
    let seed = 7; const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let n = 0; n < 1500; n++) {
      const pantry = CHIPS.filter(() => rand() < 0.2);
      const energy = (['low', 'medium', 'high'] as const)[n % 3];
      const location = (['home', 'commute', 'work'] as const)[n % 3 === 0 ? 1 : n % 2 ? 0 : 2];
      const keys = new Set(pantry.map(ingredientKey));
      for (const r of scoreMeals(check(pantry, energy, location), defaultPreferences, [])) {
        if (r.meal.category === 'buy') continue;
        const missing = r.meal.ingredients.filter(i => !['water', 'oil', 'salt', 'seasoning cubes'].includes(ingredientKey(i)) && !keys.has(ingredientKey(i)));
        expect(missing, `${r.meal.id} with ${pantry.join('+')}`).toEqual([]);
        if (energy === 'low') expect(r.meal.activeMinutes <= 10 && r.meal.minutes <= 35).toBe(true);
      }
    }
  });
});

describe('variety', () => {
  it('buy suggestions change order across days but are stable within a day', () => {
    const topBuy = (day: string) => scoreMeals(check(['Bread'], 'medium', 'commute', day), defaultPreferences, []).find(r => r.meal.category === 'buy')!.meal.id;
    const days = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
    expect(new Set(days.map(topBuy)).size).toBeGreaterThan(2);
    expect(topBuy('2026-12-18')).toBe(topBuy('2026-12-18'));
    expect(dailyVariety('x', 'd')).toBeGreaterThanOrEqual(0);
    expect(dailyVariety('x', 'd')).toBeLessThan(6);
  });
  it('"another idea" never repeats what the recommendation screen showed', () => {
    const ranked = scoreMeals(check(['Bread', 'Eggs', 'Oil', 'Water', 'Plantain'], 'medium'), defaultPreferences, []);
    const shown = pickRecommendations(ranked).map(r => r.meal.id);
    const more = moreIdeas(ranked, shown).map(r => r.meal.id);
    expect(more.length).toBeGreaterThan(0);
    expect(more.some(id => shown.includes(id))).toBe(false);
  });
});

describe('one-item-away tips', () => {
  it('suggests the single missing item, never a recommendation', () => {
    const tips = nearMisses(check(['Pasta', 'Oil'], 'medium'), defaultPreferences);
    expect(tips.map(t => `${t.meal.name}:${t.need}`)).toContain('White spaghetti & stew:Stew');
    expect(ids(check(['Pasta', 'Oil'], 'medium'))).not.toContain('spaghetti-tomato');
  });
  it('respects energy, restrictions and an unknown pantry', () => {
    expect(nearMisses(check(['Dry beans', 'Onions', 'Palm oil'], 'low'), defaultPreferences)).toEqual([]);
    expect(nearMisses(check(['Bread'], 'low'), { ...defaultPreferences, dislikes: ['egg'] }).some(t => t.need === 'Eggs')).toBe(false);
    expect(nearMisses({ ...check(['Pasta', 'Oil']), pantryStatus: 'unsure' }, defaultPreferences)).toEqual([]);
  });
  it('water alone never counts as having part of a meal', () => {
    expect(nearMisses(check(['Noodles', 'Eggs', 'Water'], 'low', 'commute'), defaultPreferences).some(t => t.meal.id === 'plain-soaked-garri')).toBe(false);
  });
  it('never offers a prepared soup as the missing item for raw garri', () => {
    const tips = nearMisses(check(['Garri', 'Potatoes'], 'medium'), defaultPreferences);
    expect(tips.length).toBeLessThanOrEqual(2);
    expect(tips.every(t => !/soup/i.test(t.need) || t.meal.ingredients.includes(t.need))).toBe(true);
  });
});

describe('meat and free-text restrictions', () => {
  const allowedIds = (dislikes: string[], pantry: string[] = [], energy: Energy = 'high', location: Location = 'home') =>
    scoreMeals(check(pantry, energy, location), { ...defaultPreferences, dislikes }, []).map(r => r.meal.id);
  const everything = CHIPS;

  it('"meat" removes meat dishes and unverified vendor food but keeps fish', () => {
    const ids = allowedIds(['meat'], [...everything, 'Sardines', 'Tuna']);
    expect(ids).not.toContain('rice-stew-leftover');
    expect(ids).not.toContain('buy-chicken');
    expect(ids.some(id => id.startsWith('buy-'))).toBe(false);
    expect(ids).toContain('sardine-sandwich');
    expect(ids).toContain('jollof-rice');
  });
  it('"no pork" / "pork" only removes dishes known to contain it, not everything', () => {
    const ids = allowedIds(['no pork'], [], 'low', 'commute');
    expect(ids).toContain('buy-rice');
    expect(ids.length).toBeGreaterThan(5);
  });
  it('specific meats block the dishes that contain them', () => {
    expect(allowedIds(['beef'], [], 'low', 'commute')).not.toContain('buy-suya');
    expect(allowedIds(['beef'], [], 'low', 'commute')).not.toContain('buy-shawarma');
    expect(allowedIds(['chicken'], [], 'low', 'commute')).not.toContain('buy-chicken');
    expect(allowedIds(['chicken'], [], 'low', 'commute')).toContain('buy-suya');
  });
  it('reminds the vendor about the avoided meat on buy suggestions', () => {
    const top = scoreMeals(check([], 'low', 'commute'), { ...defaultPreferences, dislikes: ['pork'] }, [])[0];
    expect(top.meal.category).toBe('buy');
    expect(top.reason).toMatch(/no pork/i);
  });
  it('never silently ignores a word it cannot check', async () => {
    const { describeRestrictions } = await import('../lib/recommendation/restrictions');
    const r = describeRestrictions(['pork', 'groundnuts', 'xyzzy']);
    expect(r.understood).toEqual(expect.arrayContaining(['pork', 'groundnuts']));
    expect(r.unknown).toEqual(['xyzzy']);
  });
  it('existing allergy and diet rules still hold', () => {
    expect(allowedIds(['peanut'], [])).toHaveLength(0);
    expect(allowedIds(['egg'], ['Bread', 'Eggs', 'Water'], 'low')).not.toContain('boiled-egg-toast');
    expect(scoreMeals(check(everything, 'high'), { ...defaultPreferences, dislikes: ['vegan'] }, []).every(r => r.meal.dietaryTags.includes('vegan'))).toBe(true);
    expect(allowedIds(['allergic to fish'], [...everything, 'Sardines'])).not.toContain('sardine-sandwich');
  });
});
