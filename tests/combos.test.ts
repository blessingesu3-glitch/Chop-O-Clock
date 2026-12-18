import { describe, expect, it } from 'vitest';
import { generateCombos, comboById } from '../lib/meals/combos';
import { mealById } from '../lib/meals/catalogue';
import { nearMisses, pickRecommendations, scoreMeals } from '../lib/recommendation/engine';
import { defaultPreferences } from '../lib/types';
import type { CheckIn, Energy, Location } from '../lib/types';

const check = (ingredients: string[], energy: Energy = 'high', location: Location = 'home', noOil = false): CheckIn =>
  ({ ingredients, energy, location, pantryStatus: 'confirmed', localDate: '2026-12-18', noOil });
const shown = (c: CheckIn) => pickRecommendations(scoreMeals(c, defaultPreferences, []));
const names = (c: CheckIn) => shown(c).map(r => r.meal.name);
const ENERGIES: Energy[] = ['low', 'medium', 'high'];
const PLACES: Location[] = ['home', 'commute', 'work'];

describe('Farida’s real test cases', () => {
  it('pasta + potatoes + egg: never sends you to a vendor; every idea is made from what you have', () => {
    for (const e of ENERGIES) for (const l of PLACES) {
      const picks = shown(check(['Pasta', 'Potatoes', 'Eggs'], e, l));
      expect(picks.length).toBeGreaterThan(0);
      expect(picks.every(p => p.meal.category !== 'buy'), `${e}/${l}`).toBe(true);
      expect(picks[0].missing).toEqual([]);
    }
    expect(names(check(['Pasta', 'Potatoes', 'Eggs']))).toEqual(expect.arrayContaining(['White spaghetti & scrambled egg', 'Boiled potatoes & fried egg']));
  });
  it('pasta + stew → white spaghetti & stew, first, in every situation', () => {
    for (const e of ENERGIES) for (const l of PLACES) expect(names(check(['Pasta', 'Stew'], e, l))[0]).toBe('White spaghetti & stew');
  });
  it('pasta + stew + potatoes → spaghetti & stew AND boiled potatoes & stew', () => {
    for (const e of ENERGIES) expect(names(check(['Pasta', 'Stew', 'Potatoes'], e))).toEqual(expect.arrayContaining(['White spaghetti & stew', 'Boiled potatoes & stew']));
  });
  it('buy food only appears when nothing at all can be made', () => {
    expect(shown(check(['Spaghetti', 'Stew'])).some(p => p.meal.category === 'buy')).toBe(false);
    expect(shown({ ...check([]), pantryStatus: 'skipped' }).every(p => p.meal.category === 'buy')).toBe(true);
  });
});

describe('Nigerian pairing rules', () => {
  const plates = (items: string[]) => generateCombos(items).map(m => m.name);
  it('pairs swallow with soup, not with stew or pasta', () => {
    expect(plates(['Semovita', 'Ogbono soup'])).toContain('Semo & ogbono');
    expect(plates(['Garri', 'Stew']).some(n => /eba/i.test(n))).toBe(false);
    expect(plates(['Spaghetti', 'Egusi soup']).some(n => /egusi/i.test(n))).toBe(false);
    expect(plates(['Rice', 'Ogbono soup']).some(n => /ogbono/i.test(n))).toBe(false);
  });
  it('knows the classics', () => {
    expect(plates(['Garri', 'Cooked beans'])).toContain('Beans & garri');
    expect(plates(['Pap', 'Moi moi'])).toContain('Pap & moi moi');
    expect(plates(['Bread', 'Stew'])).toContain('Bread & stew');
    expect(plates(['Jollof rice', 'Cooked chicken'])).toContain('Jollof rice & chicken');
    expect(plates(['Potatoes', 'Eggs'])).toContain('Chips & fried egg');
    expect(plates(['Rice', 'Stew', 'Eggs'])).toContain('White rice, stew & boiled egg');
  });
  it('egg sauce only when tomatoes and onions are there; out of oil means no frying', () => {
    expect(plates(['Yam', 'Eggs']).some(n => /egg sauce/.test(n))).toBe(false);
    expect(generateCombos(['Potatoes', 'Eggs'], { noOil: true }).map(m => m.name).some(n => /fried|chips|dodo/i.test(n))).toBe(false);
    expect(names(check(['Potatoes', 'Eggs'], 'high', 'home', true)).some(n => /fried|chips/i.test(n))).toBe(false);
  });
  it('"no strength" gets easy plates, not a vendor', () => {
    expect(names(check(['Bread', 'Stew'], 'low'))[0]).toBe('Bread & stew');
    expect(shown(check(['Rice', 'Stew'], 'low')).every(p => p.meal.activeMinutes <= 10)).toBe(true);
  });
  it('a single staple gets an honest stopgap and a one-item tip, not a vendor', () => {
    expect(names(check(['Rice']))[0]).toBe('White rice on its own');
    expect(nearMisses(check(['Rice']), defaultPreferences)[0].need).toBe('Stew');
  });
  it('restrictions apply to combinations too', () => {
    const r = scoreMeals(check(['Bread', 'Corned beef', 'Sausages', 'Eggs']), { ...defaultPreferences, dislikes: ['beef'] }, []);
    expect(r.some(x => /corned beef|sausages/i.test(x.meal.name))).toBe(false);
    const v = scoreMeals(check(['Rice', 'Stew', 'Eggs']), { ...defaultPreferences, dislikes: ['vegetarian'] }, []);
    expect(v.some(x => /stew/i.test(x.meal.name))).toBe(false);
  });
  it('saved combo dinners can be rebuilt for history', () => {
    for (const m of generateCombos(['Rice', 'Stew', 'Eggs', 'Cooked chicken', 'Garri', 'Cooked beans', 'Potatoes'])) {
      expect(comboById(m.id)?.name).toBe(m.name);
      expect(mealById(m.id)?.name).toBe(m.name);
    }
  });
});
