import { type FormEvent } from 'react';
import Image from 'next/image';
import { ChevronRight, Flame, LoaderCircle, ShieldCheck, Trophy, Users } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';

export function AuthScreen({ mode, setMode, onSubmit, busy, error }: { mode: 'login'|'register'; setMode:(mode:'login'|'register')=>void; onSubmit:(event:FormEvent<HTMLFormElement>)=>void; busy:boolean; error:string }) {
  return (
    <main className="auth-page">
      <div className="auth-side">
        <Image className="brand-mark brand-logo auth-mark" src="/onemorerep-logo.png" alt="OneMoreRep" width={42} height={42} priority />
        <div className="auth-brand">OneMoreRep</div>
        <div className="auth-badge">Training club</div>
        <h1>Log the session.<br /><span>Hold the board.</span></h1>
        <p>Morning and evening workouts earn EXP. Streaks, photos, and the monthly standings stay inside your group.</p>
        <div className="auth-mini-stats">
          <div><Flame size={18} /><b>Daily streak</b></div>
          <div><Trophy size={18} /><b>Monthly standings</b></div>
          <div><Users size={18} /><b>Friends only</b></div>
        </div>
      </div>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-top"><div className="auth-eyebrow">{mode === 'login' ? 'Sign in' : 'Join'}</div><ThemeToggle /></div>
          <h2>{mode === 'login' ? 'Back on the board' : 'Create your account'}</h2>
          <p className="muted">{mode === 'login' ? 'Use the username and password for your club account.' : 'Pick a username your group will see on the standings.'}</p>
          {error && <div className="error-banner auth-error">{error}</div>}
          <form method="post" onSubmit={onSubmit} className="auth-form">
            <label>Username<input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} minLength={3} maxLength={40} pattern="[a-zA-Z]{3,40}" title="Use 3–40 letters only. Your username will be saved in lowercase." required placeholder="letters only" onInput={event => { event.currentTarget.value = event.currentTarget.value.replace(/[^a-zA-Z]/g, '').toLowerCase(); }} /></label>
            {mode === 'register' && <label>Display name<input name="display_name" autoComplete="name" maxLength={80} required placeholder="Name on the board" /></label>}
            <label>Password<input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' ? 8 : 1} maxLength={72} required placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'} /></label>
            <button className="primary-button auth-submit" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin" /> : null}{mode === 'login' ? 'Sign in' : 'Create account'}<ChevronRight size={17} /></button>
          </form>
          <p className="auth-switch">{mode === 'login' ? 'Need an account?' : 'Already training here?'} <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
          <div className="auth-private"><ShieldCheck size={15} /> Workouts and photos stay private until you share them.</div>
        </div>
      </section>
    </main>
  );
}
