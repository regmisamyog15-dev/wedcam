// Early-Boot Global PWA Install Prompt Capture
// Captures Chrome/Edge/Android `beforeinstallprompt` at module boot so 1-click Add to Home Screen
// is NEVER missed even if the browser fires the event before React finishes hydrating.
import { useState, useEffect } from 'react';
import { isStandaloneMode } from './session';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let installedFlag = false;
let initialized = false;
const listeners = new Set<() => void>();

function notifyAll(): void {
  listeners.forEach((fn) => fn());
}

export function initPwaInstallCapture(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;
  installedFlag = isStandaloneMode();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredInstallPrompt = e as BeforeInstallPromptEvent;
    notifyAll();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    installedFlag = true;
    notifyAll();
  });
}

export async function triggerDirectPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredInstallPrompt) return 'unavailable';
  const promptEvt = deferredInstallPrompt;
  deferredInstallPrompt = null;
  notifyAll();
  try {
    await promptEvt.prompt();
    const choice = await promptEvt.userChoice;
    if (choice.outcome === 'accepted') {
      installedFlag = true;
      notifyAll();
    }
    return choice.outcome;
  } catch {
    return 'unavailable';
  }
}

export function usePwaInstall(): {
  canOneClickInstall: boolean;
  isInstalled: boolean;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
} {
  const [, setTick] = useState(0);

  useEffect(() => {
    initPwaInstallCapture();
    const bump = () => setTick((t) => t + 1);
    listeners.add(bump);
    return () => {
      listeners.delete(bump);
    };
  }, []);

  return {
    canOneClickInstall: Boolean(deferredInstallPrompt) && !installedFlag,
    isInstalled: installedFlag || isStandaloneMode(),
    triggerInstall: triggerDirectPwaInstall
  };
}

// iOS cannot install programmatically. The closest to "1 tap": open the native share sheet
// directly (it contains "Add to Home Screen"). Must be called synchronously from a tap.
export function openIosShareSheet(title = 'WEDCAM BETA'): void {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
  if (!/iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
  navigator.share({ title, url: window.location.href }).catch(() => {});
}
