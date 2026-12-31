import { getElement } from './dom.js';
import { readSetting, saveSetting } from './storage.js';

// Not standard: missing from the types of TypeScript.
/** @typedef {Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }} InstallPromptEvent */
/** @typedef {Window & { pendingInstallPrompt?: InstallPromptEvent }} InstallWindow */
/** @typedef {Navigator & { standalone?: boolean }} IOSNavigator */

const DISMISSED_KEY = 'install-dismissed';

function isIOS() {
  // iPadOS identifies itself as a Mac, but a Mac has no touch screen.
  return /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

function isMobile() {
  return isIOS() || /Android/.test(navigator.userAgent);
}

function isInstalled() {
  return matchMedia('(display-mode: standalone)').matches
    || /** @type {IOSNavigator} */ (navigator).standalone === true;
}

export function initInstall() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(e => console.warn('Service worker:', e));
  }

  if (!isMobile() || isInstalled() || readSetting(DISMISSED_KEY)) return;

  const banner = getElement('install-banner');
  const text = getElement('install-text');
  const installBtn = getElement('install-btn');

  getElement('install-close').addEventListener('click', () => {
    banner.hidden = true;
    saveSetting(DISMISSED_KEY, '1');
  });

  if (isIOS()) {
    // iOS has no install API: the user has to go through the share menu.
    text.textContent = 'Pour installer l’application : touchez Partager, puis « Sur l’écran d’accueil ».';
    installBtn.hidden = true;
    banner.hidden = false;
    return;
  }

  /** @type {InstallPromptEvent | null} */
  let promptEvent = null;
  /** @param {InstallPromptEvent} event */
  const offerInstall = (event) => {
    event.preventDefault();
    promptEvent = event;
    banner.hidden = false;
  };

  // The event may have been fired before this module was loaded (see index.html).
  const { pendingInstallPrompt } = /** @type {InstallWindow} */ (window);
  if (pendingInstallPrompt) offerInstall(pendingInstallPrompt);
  window.addEventListener('beforeinstallprompt', e => offerInstall(/** @type {InstallPromptEvent} */ (e)));
  window.addEventListener('appinstalled', () => { banner.hidden = true; });

  installBtn.addEventListener('click', async () => {
    if (!promptEvent) return;
    banner.hidden = true;
    const { outcome } = await promptEvent.prompt();
    if (outcome === 'dismissed') saveSetting(DISMISSED_KEY, '1');
  });
}
