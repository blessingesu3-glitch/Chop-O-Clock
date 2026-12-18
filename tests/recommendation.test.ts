import { describe, expect, it } from 'vitest';
import { MEALS } from '../lib/meals/catalogue';
import { buyAlternative, isMealAllowed, pickRecommendations, scoreMeals } from '../lib/recommendation/engine';
import { defaultPreferences } from '../lib/types';
const base = { ...defaultPreferences };
const input = { energy: 'low' as const, location: 'home' as const, ingredients: ['Bread', 'Eggs', 'Oil'] };
describe('Nigerian dinner recommendations', () => {
  it('contains at least 35 curated meals with essential metadata', () => {
    expect(MEALS.length).toBeGreaterThanOrEqual(35);
    expect(new Set(MEALS.map((m) => m.id)).size).toBe(MEALS.length);
    for (const m of MEALS) { expect(m.steps.length).toBeGreaterThan(0); expect(m.activeMinutes).toBeGreaterThanOrEqual(0); }
  });
  it('hard-filters egg allergens even if bread and eggs are on hand', () => {
    const ranked = scoreMeals(input, { ...base, dislikes: ['egg'] }, []);
    expect(ranked.every(({meal}) => !meal.allergens.includes('egg'))).toBe(true);
    expect(ranked.find(({meal}) => meal.id === 'bread-egg')).toBeUndefined();
  });
  it('respects vegan diets, gluten, fish and peanut allergies', () => {
    expect(isMealAllowed(MEALS.find((m) => m.id === 'bread-egg')!, ['vegan'])).toBe(false);
    expect(isMealAllowed(MEALS.find((m) => m.id === 'garri-groundnuts')!, ['peanut'])).toBe(false);
    expect(isMealAllowed(MEALS.find((m) => m.id === 'buy-grilled-fish')!, ['fish'])).toBe(false);
    expect(isMealAllowed(MEALS.find((m) => m.id === 'toast-tea')!, ['gluten free'])).toBe(false);
  });
  it('does not mistake uncooked rice for confirmed cooked rice', () => {
    const ranked = scoreMeals({ ...input, energy: 'medium', ingredients: ['Rice', 'Stew'] }, base, []);
    expect(ranked.find((r) => r.meal.id === 'rice-stew-leftover')).toBeUndefined();
    expect(ranked.find((r) => r.meal.id === 'white-rice-stew')).toBeDefined();
  });
  it('never invents egusi or okra soup from garri and potatoes', () => {
    for (const energy of ['low', 'medium', 'high'] as const) {
      const ranked = scoreMeals({ energy, location: 'home', ingredients: ['Garri', 'Potatoes'] }, base, []);
      const choices = pickRecommendations(ranked);
      expect(ranked.find(({ meal }) => meal.id === 'eba-egusi')).toBeUndefined();
      expect(ranked.find(({ meal }) => meal.id === 'eba-okra')).toBeUndefined();
      expect(ranked.find(({ meal }) => meal.id === 'plain-soaked-garri')).toBeDefined();
      // Boiling potatoes is mostly waiting, so it's allowed even with "no strength".
      expect(ranked.find(({ meal }) => meal.id === 'plain-boiled-potatoes')).toBeDefined();
      expect(['plain-soaked-garri', 'plain-boiled-potatoes']).toContain(ranked[0].meal.id);
      expect(choices.every(({ meal }) => meal.category === 'buy' || meal.ingredients.every(i => ['Garri', 'Potatoes', 'Water'].includes(i)))).toBe(true);
      expect(ranked[0].missing).toEqual([]); // water is assumed
    }
  });
  it('does not suggest a cooking recipe if its main ingredient was not confirmed', () => {
    const ranked = scoreMeals({ ...input, ingredients: ['Garri'] }, base, []);
    expect(ranked.find(({meal}) => meal.id === 'garri-milk')).toBeUndefined();
    expect(ranked.find(({meal}) => meal.id === 'garri-groundnuts')).toBeUndefined();
    expect(ranked.find(({meal}) => meal.id === 'eba-egusi')).toBeUndefined();
    expect(ranked.find(({meal}) => meal.id === 'plain-soaked-garri')).toBeDefined();
  });
  it('favours low-effort or bought options for exhausted users without pantry confirmation', () => {
    const ranked = scoreMeals({ ...input, ingredients: [] }, base, []);
    expect(['buy', 'quick']).toContain(ranked[0].meal.category);
    expect(ranked[0].meal.activeMinutes).toBeLessThan(15);
  });
  it('avoids recently eaten meals and supplies unique, diverse alternatives', () => {
    const baseline = scoreMeals(input, base, []);
    const oldBest = baseline[0].meal.id;
    const history = [{id:'d1',mealId:oldBest,localDate:'2026-10-29',createdAt:'2026-10-29T19:00:00Z',checkIn:input}];
    const ranked = scoreMeals(input, base, history);
    expect(ranked.find((r) => r.meal.id === oldBest)!.score).toBeLessThan(baseline[0].score);
    const selection = pickRecommendations(ranked);
    expect(new Set(selection.map(({meal}) => meal.id)).size).toBe(selection.length);
    // Buying is only a backup: with a cookable pantry, no buy options are padded in.
    expect(selection.length).toBeGreaterThanOrEqual(1);
    expect(selection.every(({meal}) => meal.category !== 'buy')).toBe(true);
    expect(buyAlternative(ranked)?.meal.category).toBe('buy');
  });
  it('supports an empty catalogue without crashing', () => expect(pickRecommendations([], 2)).toEqual([]));
});
