// Leaving the game for another tab or app: the tab's title says the devils are partying, and coming back
// says they hid, for a few seconds (away.* in the locale files). Leaving also pauses a round (main.ts).
import { t } from './core.js';

const BACK = 3000;   // ms the welcome back stays in the title
let gone = false, backT = 0;
document.addEventListener('visibilitychange', () => {
  if (!i18next.isInitialized) return;
  clearTimeout(backT);
  if (document.hidden) {
    gone = true;
    document.title = `😈 ${t('away.gone')}`;
    return;
  }
  if (!gone) return;   // a tab opened in the background, seen for the first time: nothing to come back to
  gone = false;
  document.title = `🌿 ${t('away.back')}`;
  backT = setTimeout(() => { document.title = t('seo.title'); }, BACK);
});
