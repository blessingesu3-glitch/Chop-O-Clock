'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CarFront, Check, ChevronRight, House, Plus, BriefcaseBusiness } from 'lucide-react';
import { AppFrame, Button, Loading } from '@/components/ui';
import { useApp } from '@/components/app-provider';
import { INGREDIENTS, localDay } from '@/lib/types';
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
const ingredientLabels: Record<string, string> = {
  Rice: '🍚', Eggs: '🥚', Bread: '🍞', Noodles: '🍜', Stew: '🥘', Beans: '🫘',
  Yam: '🍠', Plantain: '🍌', Garri: '🥣', Pasta: '🍝', Potatoes: '🥔', Vegetables: '🥬',
};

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

  useEffect(() => {
    if (ready && !data.onboarded) router.replace('/onboarding');
  }, [ready, data.onboarded, router]);

  const suggestions = useMemo(() => [...new Set([
    ...INGREDIENTS.slice(0, 12),
    'Cooked rice', 'Cooked beans', 'Dry beans', 'Oil', 'Water',
    ...data.preferences.usualIngredients,
    ...(data.lastCheckIn?.ingredients || []),
  ])], [data.preferences.usualIngredients, data.lastCheckIn]);
  const previouslySeen = useMemo(() => [...new Set([
    ...data.preferences.usualIngredients,
    ...(data.lastCheckIn?.ingredients || []),
  ])].filter(Boolean), [data.preferences.usualIngredients, data.lastCheckIn]);

  if (!ready) return <Loading />;

  const toggle = (ingredient: string) => {
    setPantryStatus('confirmed');
    setIngredients(previous => previous.some(i => i.toLowerCase() === ingredient.toLowerCase())
      ? previous.filter(i => i.toLowerCase() !== ingredient.toLowerCase())
      : [...previous, ingredient]);
  };
  const addCustom = () => {
    const item = custom.trim().slice(0, 60);
    if (item) {
      setPantryStatus('confirmed');
      setIngredients(previous => previous.some(i => i.toLowerCase() === item.toLowerCase()) ? previous : [...previous, item]);
    }
    setCustom('');
  };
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
    saveCheckIn({ location, energy, ingredients: items, pantryStatus: status, localDate: localDay(data.preferences.timezone) });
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
          <div className="night-ingredients-grid">{[...new Set([...suggestions, ...ingredients])].map(i => <button type="button" key={i} aria-pressed={ingredients.some(selected => selected.toLowerCase() === i.toLowerCase())} className={`night-ingredient ${ingredients.some(selected => selected.toLowerCase() === i.toLowerCase()) ? 'is-selected' : ''}`} onClick={() => toggle(i)}>
            <span aria-hidden="true">{ingredientLabels[i] || '•'}</span><strong>{i}</strong>{ingredients.includes(i) && <Check className="night-ingredient-check" size={14} />}
          </button>)}</div>
          <div className="night-add"><Plus size={18} /><input aria-label="Add another ingredient" placeholder="Add another ingredient, including cooked leftovers" value={custom} onChange={e => setCustom(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }} /><button type="button" onClick={addCustom}>Add</button></div>
        </>}
        <p className="night-subtle">Raw rice is different from cooked rice. Select or type the food exactly as it is.</p>
      </div>}
      <div className="night-flow-actions">
        <Button onClick={next} disabled={(step === 1 && !location) || (step === 2 && !energy)}>{step === 3 ? 'Find my dinner' : 'Next'}</Button>
        {step === 3 && <button className="night-skip" type="button" onClick={() => skipPantry('skipped')}>Skip ingredients <ChevronRight size={14} /></button>}
      </div>
    </div>
  </AppFrame>;
}
