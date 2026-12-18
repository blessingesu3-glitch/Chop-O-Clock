'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CarFront, Check, ChevronRight, House, Plus, Search, BriefcaseBusiness } from 'lucide-react';
import { AppFrame, Button, Loading } from '@/components/ui';
import { useApp } from '@/components/app-provider';
import { localDay } from '@/lib/types';
import { INGREDIENT_EMOJI, INGREDIENT_GROUPS, canonicalIngredient, ingredientKey, searchPantry } from '@/lib/recommendation/ingredients';
import type { Energy, Location, PantryStatus } from '@/lib/types';

const places: { id: Location; icon: typeof House; title: string; caption: string }[] = [
  { id: 'commute', icon: CarFront, title: 'Heading home', caption: 'On my way' },
  { id: 'home', icon: House, title: 'Already home', caption: 'Done for the day' },
  { id: 'work', icon: BriefcaseBusiness, title: 'Still at work', caption: 'Planning ahead' },
];
const energies: { id: Energy; emoji: string; title: string; caption: string }[] = [
  { id: 'low', emoji: '😩', title: 'No strength abeg', caption: 'Almost zero effort' },
  { id: 'medium', emoji: '😮‍💨', title: 'I can manage small', caption: 'Something simple' },
  { id: 'high', emoji: '😋', title: 'I can actually cook', caption: 'A little kitchen time is fine' },
];
const GROUPED = new Set(INGREDIENT_GROUPS.flatMap(g => g.items.map(ingredientKey)));

export default function CheckIn() {
  const router = useRouter();
  const { ready, data, saveCheckIn } = useApp();
  const [step, setStep] = useState(1);
  const [location, setLocation] = useState<Location | null>(null);
  const [energy, setEnergy] = useState<Energy | null>(null);
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [pantryStatus, setPantryStatus] = useState<PantryStatus>('skipped');
  const [custom, setCustom] = useState('');
  const [pantryEditing, setPantryEditing] = useState(false);
  const [noOil, setNoOil] = useState(false);

  useEffect(() => {
    if (ready && !data.onboarded) router.replace('/onboarding');
  }, [ready, data.onboarded, router]);

  const previouslySeen = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of [...data.preferences.usualIngredients, ...(data.lastCheckIn?.ingredients || [])]) {
      const name = canonicalIngredient(item);
      if (name && !seen.has(ingredientKey(name))) seen.set(ingredientKey(name), name);
    }
    return [...seen.values()];
  }, [data.preferences.usualIngredients, data.lastCheckIn]);

  if (!ready) return <Loading />;

  const isSelected = (ingredient: string) => ingredients.some(i => ingredientKey(i) === ingredientKey(ingredient));
  const toggle = (ingredient: string) => {
    setPantryStatus('confirmed');
    setIngredients(previous => previous.some(i => ingredientKey(i) === ingredientKey(ingredient))
      ? previous.filter(i => ingredientKey(i) !== ingredientKey(ingredient))
      : [...previous, canonicalIngredient(ingredient)]);
  };
  const addCustom = () => {
    // "tomato" becomes Tomatoes, "leftover rice" becomes Cooked rice; unknown food is kept as typed.
    const match = searchPantry(custom).find(m => ingredientKey(m) === ingredientKey(custom)) ?? (searchPantry(custom).length === 1 ? searchPantry(custom)[0] : undefined);
    const item = match ?? canonicalIngredient(custom.slice(0, 60));
    if (item) {
      setPantryStatus('confirmed');
      setIngredients(previous => previous.some(i => ingredientKey(i) === ingredientKey(item)) ? previous : [...previous, item]);
    }
    setCustom('');
  };
  // Saved or typed items that aren't in the standard groups still get a chip.
  const extras = [...new Set([...previouslySeen, ...ingredients])].filter(i => !GROUPED.has(ingredientKey(i)));
  const chip = (i: string) => <button type="button" key={i} aria-pressed={isSelected(i)} className={`night-ingredient ${isSelected(i) ? 'is-selected' : ''}`} onClick={() => toggle(i)}>
    <span aria-hidden="true">{INGREDIENT_EMOJI[i] || '•'}</span><strong>{i}</strong>{isSelected(i) && <Check className="night-ingredient-check" size={14} />}
  </button>;
  const confirmSaved = () => {
    setIngredients(previouslySeen);
    setPantryStatus('confirmed');
    setPantryEditing(false);
  };
  const skipPantry = (status: PantryStatus = 'unsure') => {
    setIngredients([]);
    setPantryStatus(status);
    submit([], status);
  };
  const submit = (items = ingredients, status = pantryStatus) => {
    if (!energy || !location) return;
    saveCheckIn({ location, energy, ingredients: items, pantryStatus: status, localDate: localDay(data.preferences.timezone), noOil });
    router.push('/recommendations');
  };
  const next = () => {
    if (step === 1 && location) setStep(2);
    else if (step === 2 && energy) setStep(3);
    else if (step === 3) submit();
  };
  const copy = [
    { title: 'Where are you right now?', hint: 'Different evenings need different dinner plans.' },
    { title: 'How much strength is left?', hint: 'No judgement. We’ll match your energy.' },
    { title: 'What do you have at home?', hint: 'Only confirm what you know is available. You can skip.' },
  ];

  return <AppFrame eyebrow="ONE LESS DECISION">
    <div className="night-flow">
      <div className="night-flow-head">
        <div className="night-flow-tools">
          <button aria-label="Previous step" type="button" onClick={() => step > 1 ? setStep(s => s - 1) : router.push('/home')}><ArrowLeft size={20} /></button>
          <div className="night-flow-track" aria-label={`Step ${step} of 3`}>{[1, 2, 3].map(s => <span key={s} className={s <= step ? 'is-done' : ''} />)}</div>
          <span>{step} of 3</span>
        </div>
        <h1>{copy[step - 1].title}</h1>
        <p>{copy[step - 1].hint}</p>
      </div>
      {step === 1 && <div className="night-choice-grid night-place-grid">
        {places.map(({ id, icon: Icon, title, caption }) => <button type="button" key={id} aria-pressed={location === id} className={`night-choice-card ${location === id ? 'is-selected' : ''}`} onClick={() => setLocation(id)}>
          <span className="night-place-icon"><Icon size={30} /></span><strong>{title}</strong><small>{caption}</small>{location === id && <span className="night-selected-mark"><Check size={15} /></span>}
        </button>)}
      </div>}
      {step === 2 && <div className="night-choice-grid night-energy-grid">
        {energies.map(({ id, emoji, title, caption }) => <button type="button" key={id} aria-pressed={energy === id} className={`night-choice-card ${energy === id ? 'is-selected' : ''}`} onClick={() => setEnergy(id)}>
          <span className="night-choice-emoji" aria-hidden="true">{emoji}</span><strong>{title}</strong><small>{caption}</small>{energy === id && <span className="night-selected-mark"><Check size={15} /></span>}
        </button>)}
      </div>}
      {step === 3 && <div className="night-pantry">
        {previouslySeen.length > 0 && !pantryEditing && pantryStatus !== 'confirmed' && <div className="pantry-confirmation">
          <p>Still have <strong>{previouslySeen.join(', ')}</strong> at home?</p>
          <div className="pantry-confirmation-actions">
            <button type="button" onClick={confirmSaved}>Yes, I have these</button>
            <button type="button" onClick={() => setPantryEditing(true)}>Edit ingredients</button>
            <button type="button" onClick={() => skipPantry('unsure')}>Not sure</button>
          </div>
          <small>We won’t assume saved ingredients are still available.</small>
        </div>}
        {(pantryEditing || previouslySeen.length === 0 || pantryStatus === 'confirmed') && <>
          <div className="night-add night-search"><Search size={18} /><input aria-label="Search or add an ingredient" placeholder="Search: semo, indomie, ogbono, leftover rice…" value={custom} onChange={e => setCustom(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }} />{custom.trim() && <button type="button" onClick={() => setCustom('')}>Clear</button>}</div>
          {custom.trim() ? <section className="night-ingredient-group" aria-label="Search results">
            {searchPantry(custom).length > 0
              ? <div className="night-ingredients-grid">{searchPantry(custom).map(chip)}</div>
              : <p className="night-subtle">Not on our list yet.</p>}
            {!searchPantry(custom).some(m => ingredientKey(m) === ingredientKey(custom)) && <button type="button" className="night-add-custom" onClick={addCustom}><Plus size={15} /> Add “{custom.trim()}”</button>}
          </section> : <>
          {INGREDIENT_GROUPS.map(group => {
            const picked = group.items.filter(isSelected).length;
            const chips = <div className="night-ingredients-grid">{group.items.map(chip)}</div>;
            const title = <h2>{group.title}{picked > 0 && <span> · {picked} ticked</span>}</h2>;
            // Less common groups fold away until they're needed.
            return group.folded
              ? <details key={group.id} className="night-ingredient-group night-ingredient-fold" open={picked > 0 || undefined}>
                  <summary>{title}<ChevronRight size={16} aria-hidden="true" /></summary>
                  {chips}
                </details>
              : <section key={group.id} className="night-ingredient-group" aria-label={group.title}>{title}{chips}</section>;
          })}
          {extras.length > 0 && <section className="night-ingredient-group" aria-label="Your other items">
            <h2>Your other items</h2>
            <div className="night-ingredients-grid">{extras.map(chip)}</div>
          </section>}
          </>}
          <div className="night-basics">
            <p>We assume you have <strong>salt, seasoning cubes, water</strong>{noOil ? '' : <> and <strong>a little oil</strong></>}.</p>
            <button type="button" aria-pressed={noOil} className={`night-oil-toggle ${noOil ? 'is-selected' : ''}`} onClick={() => setNoOil(v => !v)}>{noOil ? <Check size={14} /> : null} I’m out of oil</button>
          </div>
        </>}
        {ingredients.length > 0 && <p className="night-pantry-count" role="status">{ingredients.length} {ingredients.length === 1 ? 'item' : 'items'} confirmed: {ingredients.join(', ')}</p>}
        <p className="night-subtle">Raw rice isn’t cooked rice, and egusi seeds aren’t egusi soup. For leftovers, open “Leftovers”.</p>
      </div>}
      <div className="night-flow-actions">
        <Button onClick={next} disabled={(step === 1 && !location) || (step === 2 && !energy)}>{step === 3 ? 'Find my dinner' : 'Next'}</Button>
        {step === 3 && <button className="night-skip" type="button" onClick={() => skipPantry('skipped')}>Skip ingredients <ChevronRight size={14} /></button>}
      </div>
    </div>
  </AppFrame>;
}
