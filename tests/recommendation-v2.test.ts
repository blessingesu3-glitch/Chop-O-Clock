import { describe, expect, it } from 'vitest';
import { MEALS } from '../lib/meals/catalogue';
import { buyAlternative, pickRecommendations, scoreMeals } from '../lib/recommendation/engine';
import { defaultPreferences } from '../lib/types';
import type { CheckIn } from '../lib/types';

const check = (ingredients: string[], energy: CheckIn['energy'] = 'low', location: CheckIn['location'] = 'home'): CheckIn => ({
  ingredients, energy, location, pantryStatus: ingredients.length ? 'confirmed' : 'skipped',
});
const ranked = (input: CheckIn) => scoreMeals(input, defaultPreferences, []);

describe('MVP 2.0 real-life dinner decision rules', () => {
  it('does not invent a kitchen when the pantry is skipped or unsure', () => {
    expect(ranked(check([])).every(x => x.meal.category === 'buy')).toBe(true);
    expect(ranked({ ...check(['Rice']), pantryStatus: 'unsure' }).every(x => x.meal.category === 'buy')).toBe(true);
  });
  it('no strength and only dry beans: never asks for a long cook', () => {
    const r = ranked(check(['Dry beans']));
    expect(r.every(x => x.meal.category === 'buy' || (x.meal.activeMinutes <= 10 && x.meal.cleanup <= 1 && x.meal.minutes <= 25))).toBe(true);
    expect(r.find(x => x.meal.id === 'beans-porridge')).toBeUndefined();
  });
  it('garri and potatoes do not imply egusi or okra soup', () => {
    for (const energy of ['low', 'medium', 'high'] as const) {
      const r = ranked(check(['Garri', 'Potatoes'], energy));
      expect(r.some(x => x.meal.id === 'eba-egusi' || x.meal.id === 'eba-okra')).toBe(false);
      expect(r.some(x => x.meal.id === 'plain-soaked-garri')).toBe(true);
      // Water, salt, seasoning and a little oil are assumed in every kitchen, so nothing is missing.
      expect(r.find(x => x.meal.id === 'plain-soaked-garri')?.missing).toEqual([]);
    }
  });
  it('differentiates raw rice from cooked leftover rice', () => {
    expect(ranked(check(['Rice', 'Stew'], 'medium')).some(x => x.meal.id === 'rice-stew-leftover')).toBe(false);
    expect(ranked(check(['Cooked rice', 'Stew'], 'low')).some(x => x.meal.id === 'rice-stew-leftover')).toBe(true);
  });
  it('gives low-effort food priority when bread and eggs are confirmed', () => {
    const r = ranked(check(['Bread','Eggs','Water']));
    expect(r[0].meal.category).toBe('quick');
    expect(r.some(x => x.meal.id === 'boiled-egg-toast')).toBe(true);
  });
  it('prioritises buying on a commute without confirmed ingredients', () => {
    const r = ranked(check([], 'low', 'commute'));
    expect(r[0].meal.category).toBe('buy');
    expect(r[0].reason).toMatch(/on your way home/i);
    expect(r[0].reason).toMatch(/confirm availability and price/i);
  });
  it('treats restrictions as safety filters, including unknown vendor ingredients', () => {
    expect(scoreMeals(check([]), { ...defaultPreferences, dislikes: ['peanut'] }, [])).toHaveLength(0);
    expect(ranked(check(['Bread', 'Eggs', 'Water'])).some(x => x.meal.id === 'boiled-egg-toast')).toBe(true);
    expect(scoreMeals(check(['Bread', 'Eggs', 'Water']), { ...defaultPreferences, dislikes: ['egg'] }, []).some(x => x.meal.id === 'boiled-egg-toast')).toBe(false);
  });
  it('returns at most three distinct ideas, prioritising different action categories', () => {
    const ideas = pickRecommendations(ranked(check(['Bread','Eggs','Oil'], 'medium')));
    expect(ideas.length).toBeLessThanOrEqual(3);
    expect(new Set(ideas.map(x => x.meal.id)).size).toBe(ideas.length);
    expect(buyAlternative(ranked(check(['Bread','Eggs','Oil'], 'medium')))?.meal.category).toBe('buy');
  });
  it('catalogue retains unique IDs and sensible times', () => {
    expect(MEALS.length).toBeGreaterThanOrEqual(35);
    expect(MEALS.length).toBeLessThanOrEqual(50);
    expect(new Set(MEALS.map(x => x.id)).size).toBe(MEALS.length);
    expect(MEALS.every(x => x.minutes >= x.activeMinutes && x.steps.length && x.equipment)).toBe(true);
  });
});
