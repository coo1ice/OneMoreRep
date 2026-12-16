'use client';

import { useEffect, useState } from 'react';
import { Check, Dumbbell } from 'lucide-react';
import { PageHeading } from '@/components/views/shared';
import type { RoutineDay } from '@/types';
import type { View } from '@/components/views/types';

const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const starterRoutine: RoutineDay[] = [
  { day: 0, title: 'Strength · Upper', focus: 'Chest, back, shoulders, arms', exercises: [], is_rest: false },
  { day: 1, title: 'Strength · Lower', focus: 'Legs, glutes, abs, obliques', exercises: [], is_rest: false },
  { day: 2, title: 'Rest', focus: '', exercises: [], is_rest: true },
  { day: 3, title: 'Hypertrophy · Push', focus: 'Chest, shoulders, triceps', exercises: [], is_rest: false },
  { day: 4, title: 'Hypertrophy · Pull', focus: 'Back, biceps, forearms', exercises: [], is_rest: false },
  { day: 5, title: 'Hypertrophy · Legs', focus: 'Legs, glutes, abs', exercises: [], is_rest: false },
  { day: 6, title: 'Rest', focus: '', exercises: [], is_rest: true },
];

export function getRoutineDayIndex(date = new Date()) {
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(date);
  return (['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekday) + 7) % 7;
}

export function TodayRoutine({ routine, onNavigate }: { routine: RoutineDay[] | null; onNavigate?: (view: View) => void }) {
  const days = routine?.length === 7 ? routine : starterRoutine;
  const today = days.find((item) => item.day === getRoutineDayIndex()) ?? days[0];
  return <section className="panel today-routine">
    <div className="panel-heading"><div><span className="panel-kicker">{routine?.length === 7 ? 'Today’s plan' : 'Suggested split'}</span><h2>{dayNames[today.day]} · {today.is_rest ? 'Rest' : today.title || 'Workout'}</h2></div>{onNavigate&&<button className="text-button" onClick={() => onNavigate('routine')}>{routine?.length === 7 ? 'Edit routine' : 'Set up routine'}</button>}</div>
    {today.is_rest ? <p className="routine-today-focus">Rest day</p> : <>
      {today.focus && <p className="routine-today-focus">{today.focus}</p>}
      {today.exercises.length > 0 && <ul className="routine-exercises">{today.exercises.map((exercise, index) => <li key={`${exercise}-${index}`}>{exercise}</li>)}</ul>}
      {!today.focus && today.exercises.length === 0 && <p className="routine-today-focus">No workout details added.</p>}
    </>}
  </section>;
}

export function RoutineView({ routine, onSave }: { routine: RoutineDay[] | null; onSave: (days: RoutineDay[]) => Promise<void> }) {
  const [draft, setDraft] = useState<RoutineDay[]>(routine?.length === 7 ? routine : starterRoutine);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (routine?.length === 7) setDraft(routine); }, [routine]);

  function update(day: number, change: Partial<RoutineDay>) {
    setDraft((current) => current.map((item) => item.day === day ? { ...item, ...change } : item));
  }

  async function save() {
    setSaving(true);
    setError('');
    try { await onSave(draft); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save your routine.'); }
    finally { setSaving(false); }
  }

  return <>
    <PageHeading title="Workout routine" action={<button className="primary-button" onClick={() => void save()} disabled={saving}><Check size={16}/>{saving ? 'Saving…' : 'Save routine'}</button>} />
    <TodayRoutine routine={draft} />
    <section className="routine-week-section">
      <div className="panel-heading"><div><span className="panel-kicker">Weekly plan</span><h2>Set up your week</h2></div><Dumbbell className="heading-icon" size={21}/></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="routine-week-grid">{draft.map((item) => <article className={`panel routine-day-editor${item.is_rest ? ' routine-day-rest' : ''}`} key={item.day}>
        <div className="routine-day-heading"><h3>{dayNames[item.day]}</h3><button type="button" className={`routine-rest-toggle${item.is_rest ? ' is-rest' : ''}`} aria-pressed={item.is_rest} onClick={() => update(item.day, item.is_rest ? { is_rest: false, title: '', focus: '' } : { is_rest: true, title: 'Rest', focus: '', exercises: [] })}>{item.is_rest ? 'Rest day' : 'Set rest day'}</button></div>
        {item.is_rest ? <p className="muted routine-rest-label">Rest</p> : <div className="routine-fields">
          <label>Session<input maxLength={80} value={item.title} onChange={(event) => update(item.day, { title: event.target.value })} placeholder="e.g. Upper body" /></label>
          <label>Muscle groups<input maxLength={250} value={item.focus} onChange={(event) => update(item.day, { focus: event.target.value })} placeholder="e.g. Chest, back, shoulders" /></label>
          <label>Exercises<textarea maxLength={2400} rows={3} value={item.exercises.join('\n')} onChange={(event) => update(item.day, { exercises: event.target.value.split('\n').map((value) => value.trim().slice(0, 120)).filter(Boolean).slice(0, 20) })} placeholder="One exercise per line" /></label>
        </div>}
      </article>)}</div>
    </section>
  </>;
}
