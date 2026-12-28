// The rank card's office. Tap the menu's rank card to ask for a promotion: the card shakes its head, and
// the church's paperwork answers, a different line each time (rank.office in the locale files). At the top
// rank there is nothing left to ask for (rank.officeTop).
import { RANKS } from './config.js';
import { $, t, list, toast, save, rankOf } from './core.js';

const card = $('m-card');
let asked = 0;
card.addEventListener('click', () => {
  if (!i18next.isInitialized) return;
  const lines = list('rank.office');
  toast(rankOf(save.draci).r >= RANKS ? t('rank.officeTop') : lines[asked++ % lines.length], 3200);
  card.classList.remove('nope');
  void card.offsetWidth;   // so the head shake starts over on a quick second tap
  card.classList.add('nope');
});
card.addEventListener('animationend', () => card.classList.remove('nope'));
