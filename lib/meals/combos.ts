/**
 * Builds real plates from what the person actually has: a BASE (rice, spaghetti, yam,
 * eba…) plus what goes WITH it (stew, egg, sardines, egusi…), using Nigerian pairing rules.
 *
 * Pairings are explicit on purpose: "spaghetti & stew" and "eba & egusi" exist,
 * "eba & stew" and "spaghetti & egusi" don't.
 */
import { create } from '@/lib/meals/catalogue';
import { ingredientKey, pantryItem } from '@/lib/recommendation/ingredients';
import type { Meal } from '@/lib/types';

type Clean = 0 | 1 | 2 | 3;
interface Style { key: string; label: string; min: number; act: number; clean: Clean; oil?: boolean; steps: string[] }
interface Base { item: string; styles: Style[] }
interface Topping {
  key: string; items: string[]; label: string; min: number; act: number; clean: Clean; oil?: boolean;
  role: 'sauce' | 'soup' | 'egg' | 'protein' | 'side' | 'dairy';
  /** "Base:style" or "Base" (any style) this goes with. */
  with: string[];
  steps: string[];
}

const S = (key: string, label: string, min: number, act: number, clean: Clean, steps: string[], oil = false): Style => ({ key, label, min, act, clean, steps, oil });
const swallow = (label: string, flour: string): Style[] => [S('swallow', label, 7, 5, 1, [`Bring water to the boil and stir in the ${flour} until smooth and firm.`])];
const reheat = (label: string, what: string): Style[] => [S('reheat', label, 6, 3, 1, [`Reheat the ${what} until steaming hot all the way through.`])];

export const BASES: Base[] = [
  { item: 'Rice', styles: [S('boiled', 'White rice', 25, 4, 2, ['Rinse the rice and boil until soft, about 20–25 minutes.'])] },
  { item: 'Spaghetti', styles: [S('boiled', 'White spaghetti', 15, 4, 1, ['Boil the spaghetti in salted water until soft, then drain.'])] },
  { item: 'Macaroni', styles: [S('boiled', 'Macaroni', 15, 4, 1, ['Boil the macaroni in salted water until soft, then drain.'])] },
  { item: 'Noodles', styles: [S('boiled', 'Noodles', 6, 4, 1, ['Cook the noodles with the seasoning sachet.'])] },
  { item: 'Yam', styles: [S('boiled', 'Boiled yam', 25, 5, 1, ['Peel and cut the yam, then boil in salted water until soft.']),
    S('fried', 'Fried yam', 25, 15, 2, ['Peel and slice the yam, boil briefly, then fry until golden.'], true)] },
  { item: 'Potatoes', styles: [S('boiled', 'Boiled potatoes', 25, 5, 1, ['Wash and cut the potatoes, then boil in salted water until a fork goes in easily.']),
    S('chips', 'Chips', 25, 15, 2, ['Cut the potatoes into sticks and fry until golden.'], true)] },
  { item: 'Sweet potatoes', styles: [S('boiled', 'Boiled sweet potatoes', 25, 5, 1, ['Wash and cut the sweet potatoes, then boil until soft.']),
    S('fried', 'Fried sweet potatoes', 25, 14, 2, ['Slice the sweet potatoes and fry until golden.'], true)] },
  { item: 'Plantain', styles: [S('dodo', 'Dodo', 12, 9, 2, ['Slice the plantain and fry until golden.'], true),
    S('boiled', 'Boiled plantain', 20, 4, 1, ['Cut the plantain (skin on) and boil until soft.'])] },
  { item: 'Bread', styles: [S('plain', 'Bread', 0, 1, 0, ['Slice the bread.'])] },
  { item: 'Garri', styles: swallow('Eba', 'garri') },
  { item: 'Semovita', styles: swallow('Semo', 'semovita') },
  { item: 'Poundo yam', styles: swallow('Poundo', 'poundo yam flour') },
  { item: 'Amala flour', styles: swallow('Amala', 'amala flour') },
  { item: 'Wheat meal', styles: swallow('Wheat', 'wheat meal') },
  { item: 'Cooked rice', styles: reheat('Rice', 'leftover rice') },
  { item: 'Jollof rice', styles: reheat('Jollof rice', 'jollof rice') },
  { item: 'Fried rice', styles: reheat('Fried rice', 'fried rice') },
  { item: 'Cooked yam', styles: reheat('Yam', 'cooked yam') },
  { item: 'Pap', styles: [S('cooked', 'Pap', 8, 5, 1, ['Mix the pap with a little cool water, then stir in boiling water until thick.'])] },
  { item: 'Custard', styles: [S('cooked', 'Custard', 6, 4, 1, ['Mix the custard with a little cool water, then stir in boiling water until thick.'])] },
  { item: 'Oats', styles: [S('cooked', 'Oats', 7, 4, 1, ['Simmer the oats in water, stirring, until soft.'])] },
  { item: 'Cornflakes', styles: [S('plain', 'Cornflakes', 0, 1, 0, ['Pour the cornflakes into a bowl.'])] },
];

const SWALLOWS = ['Garri', 'Semovita', 'Poundo yam', 'Amala flour', 'Wheat meal'];
const soup = (key: string, item: string, label: string, extraWith: string[] = []): Topping =>
  ({ key, items: [item], label, min: 6, act: 2, clean: 1, role: 'soup', with: [...SWALLOWS, ...extraWith], steps: [`Reheat the ${item.toLowerCase()} until piping hot.`] });

export const TOPPINGS: Topping[] = [
  { key: 'stew', items: ['Stew'], label: 'stew', min: 6, act: 2, clean: 1, role: 'sauce',
    with: ['Rice', 'Spaghetti', 'Macaroni', 'Yam', 'Potatoes', 'Sweet potatoes', 'Plantain', 'Bread', 'Cooked rice', 'Cooked yam'],
    steps: ['Reheat the stew until it is bubbling hot all the way through.'] },
  soup('egusi', 'Egusi soup', 'egusi'), soup('ogbono', 'Ogbono soup', 'ogbono'), soup('okra', 'Okra soup', 'okra soup'),
  soup('efo', 'Efo riro', 'efo riro', ['Rice', 'Cooked rice', 'Yam:boiled', 'Cooked yam', 'Plantain:boiled']),
  { ...soup('ewedu', 'Ewedu soup', 'ewedu'), with: ['Amala flour', 'Garri', 'Semovita'] },
  soup('vegsoup', 'Vegetable soup', 'vegetable soup'),
  { ...soup('peppersoup', 'Pepper soup', 'pepper soup'), with: ['Yam:boiled', 'Rice', 'Cooked rice'] },
  // Eggs: one style per base, chosen in eggFor()
  { key: 'eggsauce', items: ['Eggs', 'Tomatoes', 'Onions'], label: 'egg sauce', min: 12, act: 8, clean: 1, role: 'egg', oil: true,
    with: ['Yam', 'Potatoes:boiled', 'Sweet potatoes:boiled', 'Plantain', 'Bread', 'Cooked yam', 'Rice', 'Cooked rice'],
    steps: ['Fry chopped tomatoes and onions in a little oil, add the beaten eggs and stir until fully set.'] },
  { key: 'friedegg', items: ['Eggs'], label: 'fried egg', min: 5, act: 4, clean: 1, role: 'egg', oil: true,
    with: ['Yam', 'Potatoes', 'Sweet potatoes', 'Plantain', 'Bread', 'Jollof rice', 'Fried rice', 'Cooked yam'],
    steps: ['Fry the eggs in a little oil until the whites and yolks are set.'] },
  { key: 'scrambled', items: ['Eggs'], label: 'scrambled egg', min: 5, act: 4, clean: 1, role: 'egg', oil: true,
    with: ['Spaghetti', 'Macaroni'], steps: ['Scramble the eggs in a little oil until set, then toss with the hot pasta.'] },
  { key: 'noodleegg', items: ['Eggs'], label: 'egg', min: 3, act: 1, clean: 0, role: 'egg',
    with: ['Noodles'], steps: ['Crack the egg into the noodles in the last 3 minutes and cook until set.'] },
  { key: 'boiledegg', items: ['Eggs'], label: 'boiled egg', min: 10, act: 1, clean: 1, role: 'egg',
    with: ['Rice', 'Cooked rice', 'Jollof rice', 'Fried rice', 'Yam', 'Potatoes', 'Sweet potatoes', 'Plantain', 'Bread', 'Spaghetti', 'Macaroni', 'Cooked yam'],
    steps: ['Boil the eggs for about 10 minutes, then peel.'] },
  // Tins & protein
  { key: 'sardines', items: ['Sardines'], label: 'sardines', min: 2, act: 2, clean: 0, role: 'protein', with: ['Bread', 'Spaghetti', 'Macaroni', 'Noodles'],
    steps: ['Open the tin and mash the sardines with a fork.'] },
  { key: 'tuna', items: ['Tuna'], label: 'tuna', min: 2, act: 2, clean: 0, role: 'protein', with: ['Bread', 'Spaghetti', 'Macaroni'],
    steps: ['Open the tin and flake the tuna.'] },
  { key: 'cornedbeef', items: ['Corned beef'], label: 'corned beef', min: 6, act: 4, clean: 1, role: 'protein', with: ['Bread', 'Spaghetti', 'Macaroni', 'Noodles', 'Rice'],
    steps: ['Warm the corned beef in a pan, breaking it up.'] },
  { key: 'sausages', items: ['Sausages'], label: 'sausages', min: 6, act: 3, clean: 1, role: 'protein',
    with: ['Bread', 'Spaghetti', 'Macaroni', 'Noodles', 'Potatoes:chips', 'Jollof rice', 'Fried rice'], steps: ['Fry or boil the sausages until hot through.'] },
  { key: 'chicken', items: ['Cooked chicken'], label: 'chicken', min: 6, act: 2, clean: 1, role: 'protein', with: ['Jollof rice', 'Fried rice'],
    steps: ['Warm the chicken through until piping hot.'] },
  { key: 'meat', items: ['Cooked meat'], label: 'meat', min: 6, act: 2, clean: 1, role: 'protein', with: ['Jollof rice', 'Fried rice'],
    steps: ['Warm the meat through until piping hot.'] },
  { key: 'fish', items: ['Fried fish'], label: 'fried fish', min: 5, act: 2, clean: 1, role: 'protein', with: ['Jollof rice', 'Fried rice'],
    steps: ['Warm the fish through.'] },
  // Sides
  { key: 'beans', items: ['Cooked beans'], label: 'beans', min: 6, act: 2, clean: 1, role: 'side', with: ['Bread', 'Plantain', 'Garri', 'Cooked rice', 'Rice'],
    steps: ['Reheat the beans until piping hot.'] },
  { key: 'beansporridge', items: ['Beans porridge'], label: 'beans porridge', min: 6, act: 2, clean: 1, role: 'side', with: ['Bread', 'Plantain', 'Garri'],
    steps: ['Reheat the beans porridge until piping hot.'] },
  { key: 'moimoi', items: ['Moi moi'], label: 'moi moi', min: 5, act: 1, clean: 0, role: 'side', with: ['Pap', 'Custard', 'Jollof rice', 'Fried rice', 'Cooked rice', 'Rice', 'Bread'],
    steps: ['Warm the moi moi.'] },
  { key: 'milk', items: ['Milk'], label: 'milk', min: 0, act: 1, clean: 0, role: 'dairy', with: ['Oats', 'Pap', 'Custard', 'Cornflakes'],
    steps: ['Add milk (and sugar, if you like).'] },
];

/** Bases that are a proper meal by themselves. */
const COMPLETE_ALONE = new Set(['Jollof rice', 'Fried rice']);
/** Bases never eaten on their own (swallow needs soup; cornflakes need milk). */
const NOT_ALONE = new Set([...SWALLOWS, 'Cornflakes', 'Custard', 'Pap']);

/** Proteins that can sit on top of a stew/soup plate ("rice & stew with chicken"). */
const EXTRA_PROTEINS = ['chicken', 'meat', 'fish'];

/** Combos the hand-written recipes already cover, so they aren't suggested twice. */
const COVERED_BY_RECIPES = new Set([
  'Potatoes.boiled+none', 'Noodles.boiled+none', 'Oats.cooked+none',
  'Bread.plain+friedegg', 'Plantain.dodo+friedegg', 'Noodles.boiled+noodleegg', 'Cooked rice.reheat+stew', 'Rice.boiled+stew',
  'Garri.swallow+egusi', 'Garri.swallow+okra', 'Amala flour.swallow+ewedu', 'Bread.plain+beans', 'Plantain.dodo+beans',
  'Bread.plain+sardines', 'Bread.plain+tuna', 'Yam.boiled+eggsauce', 'Cooked yam.reheat+eggsauce', 'Bread.plain+eggsauce',
  'Pap.cooked+milk', 'Bread.plain+boiledegg',
]);

const matches = (rule: string, base: string, style: string) => rule === base || rule === `${base}:${style}`;
const has = (have: Set<string>, item: string) => have.has(ingredientKey(item));
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** The one egg style that suits this base (egg sauce > the base's usual egg > boiled egg if out of oil). */
function eggFor(base: string, style: string, have: Set<string>, noOil: boolean): Topping | undefined {
  const order = ['eggsauce', 'noodleegg', 'scrambled', 'friedegg', 'boiledegg'];
  for (const key of order) {
    const t = TOPPINGS.find((x) => x.key === key)!;
    if (noOil && t.oil) continue;
    if (!t.items.every((i) => has(have, i))) continue;
    if (t.with.some((w) => matches(w, base, style))) return t;
  }
  return undefined;
}

function buildMeal(base: Base, style: Style, parts: Topping[]): Meal {
  const id = `combo:${slug(base.item)}.${style.key}+${parts.length ? parts.map((p) => p.key).join('+') : 'none'}`;
  const main = parts.filter((p) => p.role !== 'protein' || parts.length === 1);
  const extra = parts.find((p) => p.role === 'protein' && parts.length > 1);
  const withBeansGarri = base.item === 'Garri' && parts.some((p) => p.key === 'beans' || p.key === 'beansporridge');
  const baseLabel = withBeansGarri ? 'garri' : style.label;
  const names = main.map((p) => p.label);
  const alone = parts.length === 0;
  let name = alone ? `${style.label} on its own` : withBeansGarri ? `${names[0][0].toUpperCase()}${names[0].slice(1)} & garri`
    : names.length === 1 ? `${baseLabel} & ${names[0]}` : `${baseLabel}, ${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
  if (extra) name += ` with ${extra.label}`;
  const items = [base.item, ...parts.flatMap((p) => p.items)];
  const uniqueItems = [...new Set(items)];
  const minutes = Math.max(withBeansGarri ? 0 : style.min, ...parts.map((p) => p.min)) + (style.min && parts.length ? 2 : 0);
  const act = (withBeansGarri ? 1 : style.act) + parts.reduce((n, p) => n + p.act, 0);
  const cleanup = Math.min(3, Math.max(style.clean, ...parts.map((p) => p.clean)) + (parts.length > 1 ? 1 : 0)) as Clean;
  const diets = uniqueItems.map((i) => pantryItem(i)?.diet ?? 'regular');
  const diet = diets.includes('regular') ? 'regular' : diets.includes('vegetarian') ? 'vegetarian' : 'vegan';
  const meats = [...new Set(uniqueItems.flatMap((i) => pantryItem(i)?.meats ?? []))];
  const leftovers = uniqueItems.some((i) => pantryItem(i)?.prepared || /^cooked /i.test(i));
  const steps = alone ? [...style.steps, 'Eat while hot.'] : [...(withBeansGarri ? ['Put some garri in a bowl.'] : style.steps), ...parts.flatMap((p) => p.steps), 'Serve together and enjoy.'];
  const meal = create({
    id, name, emoji: '🍽️', category: minutes <= 15 ? 'quick' : 'cook', minutes, active: Math.max(act, 1), cleanup,
    ingredients: uniqueItems, steps, method: 'Combine what you have', diet, leftovers, meats,
    energy: ['low', 'medium', 'high'],
    note: leftovers ? 'Only use leftovers that were refrigerated promptly, and reheat until piping hot.'
      : alone ? 'A simple stopgap. Add stew, an egg or a tin of fish if you have one.' : undefined,
    plain: alone && !COMPLETE_ALONE.has(base.item),
  });
  return { ...meal, base: base.item };
}

/** Every sensible plate you can make from what you have. */
export function generateCombos(available: string[], opts: { noOil?: boolean } = {}): Meal[] {
  const have = new Set(available.map(ingredientKey));
  const noOil = !!opts.noOil;
  const out = new Map<string, Meal>();
  const add = (base: Base, style: Style, parts: Topping[]) => {
    const sig = `${base.item}.${style.key}+${parts.length ? parts.map((p) => p.key).join('+') : 'none'}`;
    if (COVERED_BY_RECIPES.has(sig)) return;
    const meal = buildMeal(base, style, parts);
    out.set(meal.id, meal);
  };
  for (const base of BASES) {
    if (!has(have, base.item)) continue;
    // The simplest no-oil way of cooking it, as a stopgap ("White rice on its own").
    const simplest = base.styles.find((st) => !st.oil);
    if (simplest && !NOT_ALONE.has(base.item)) add(base, simplest, []);
    for (const style of base.styles) {
      if (noOil && style.oil) continue;
      const fits = (t: Topping) => t.with.some((w) => matches(w, base.item, style.key)) && t.items.every((i) => has(have, i)) && !(noOil && t.oil);
      const egg = eggFor(base.item, style.key, have, noOil);
      const others = TOPPINGS.filter((t) => t.role !== 'egg' && fits(t));
      const singles = [...others, ...(egg ? [egg] : [])];
      for (const t of singles) add(base, style, [t]);
      // Two-part plates: stew/soup + egg or an extra protein ("boiled potatoes, stew & fried egg", "eba & egusi with fried fish").
      for (const sauce of others.filter((t) => t.role === 'sauce' || t.role === 'soup')) {
        if (egg && sauce.role === 'sauce' && (egg.key === 'friedegg' || egg.key === 'boiledegg')) add(base, style, [sauce, egg]);
        for (const key of EXTRA_PROTEINS) {
          const p = TOPPINGS.find((t) => t.key === key)!;
          if (p.items.every((i) => has(have, i))) add(base, style, [sauce, p]);
        }
      }
    }
  }
  return [...out.values()];
}

/** Rebuild a combo from its saved id (history, "tonight's dinner"). */
export function comboById(id: string): Meal | undefined {
  const m = id.match(/^combo:([a-z0-9-]+)\.([a-z]+)\+(.+)$/);
  if (!m) return undefined;
  const base = BASES.find((b) => slug(b.item) === m[1]);
  const style = base?.styles.find((s) => s.key === m[2]);
  const parts = m[3] === 'none' ? [] : m[3].split('+').map((k) => TOPPINGS.find((t) => t.key === k));
  if (!base || !style || parts.some((p) => !p)) return undefined;
  return buildMeal(base, style, parts as Topping[]);
}
