// What the game's modules find on the page without importing it: i18next (vendor/i18next.min.js, a
// classic script), and the browser features TypeScript's lists don't have yet. S (sound.ts) and I18N
// (i18n.ts) are classic scripts of this project, so their globals come from those files.
import type { i18n } from 'i18next';

declare global {
  const i18next: i18n;

  interface Window {
    // the Claude artifact preview's hot reload: the saved game survives a reload there (main.ts)
    claude?: { hot?: { ready?(fn: (d: HotData) => void): void; data?: HotData; snapshot?(fn: () => HotData): void } };
    webkitAudioContext?: typeof AudioContext;
    webkitOfflineAudioContext?: typeof OfflineAudioContext;
  }
  interface HotData { save?: Record<string, unknown> }

  // iPhone: the home-screen app
  interface Navigator { standalone?: boolean }

  // Chrome's install dialog (pwa.ts)
  interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  }
  interface WindowEventMap { beforeinstallprompt: BeforeInstallPromptEvent }
}
