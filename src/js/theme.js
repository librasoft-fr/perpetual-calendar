import { getElement } from './dom.js';
import { readSetting, saveSetting } from './storage.js';

// The initial theme is set by the inline script of index.html, before the first paint.
const THEME_KEY = 'theme';
const THEME_COLORS = { light: '#343a40', dark: '#16213e' };

/** @param {'light' | 'dark'} theme */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
  const label = theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre';
  const button = getElement('theme-btn');
  button.setAttribute('aria-label', label);
  button.title = label;
}

export function initTheme() {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

  getElement('theme-btn').addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    saveSetting(THEME_KEY, theme);
  });

  // Follow the system until the user makes a choice.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!readSetting(THEME_KEY)) applyTheme(e.matches ? 'dark' : 'light');
  });
}
