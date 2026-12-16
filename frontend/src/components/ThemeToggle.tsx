'use client';

import { Moon, Sun } from 'lucide-react';

const storageKey = 'omr-theme';

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const dark = root.dataset.theme === 'dark';
    if (dark) delete root.dataset.theme;
    else root.dataset.theme = 'dark';
    try { localStorage.setItem(storageKey, dark ? 'light' : 'dark'); } catch { /* private mode */ }
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label="Switch color theme">
      <Moon className="theme-icon-moon" size={16} />
      <Sun className="theme-icon-sun" size={16} />
      <span className="theme-label-dark">Dark</span>
      <span className="theme-label-light">Light</span>
    </button>
  );
}
