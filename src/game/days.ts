// Holy days, and a few unholy ones: on these days the menu's subtitle is a joke about the day, in gold
// (days.* in the locale files). Christmas and Epiphany follow each language's church: Russian, Serbian and
// Macedonian keep the old (Julian) calendar, so theirs fall on 7 and 19 January. Greeks fear Tuesday the
// 13th, everyone else Friday. Add ?day=2027-01-06 to the address to see a given day.
import { t } from './core.js';

const OLD = ['ru', 'sr', 'mk'];
const sub = document.querySelector('#menu .sub') as HTMLElement;

// Orthodox Easter Sunday: the Julian date by Meeus's method, moved 13 days to today's calendar (right for 1900-2099)
function easter(y: number) {
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7, n = d + e + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1 + 13);
}
function today() {
  const m = /[?&]day=(\d{4})-(\d\d)-(\d\d)/.exec(location.search);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
}

// the day's key in days.*, or '' on an ordinary day (the first that fits wins)
export function dayOf(date: Date, lang: string) {
  const md = (date.getMonth() + 1) * 100 + date.getDate(), old = OLD.includes(lang), e = easter(date.getFullYear());
  if (date.getMonth() === e.getMonth() && date.getDate() === e.getDate()) return 'easter';
  if (md === (old ? 107 : 1225)) return 'christmas';
  if (md === (old ? 119 : 106)) return 'epiphany';
  if (md === 101) return 'newYear';
  if (md === 401) return 'aprilFools';
  if (md === 1031) return 'halloween';
  if (date.getDate() === 13 && date.getDay() === (lang === 'el' ? 2 : 5)) return 'unlucky';
  return '';
}

// Called when the language changes (main.ts), after the page's texts are filled in.
export function paintDay() {
  const day = dayOf(today(), i18next.language);
  sub.classList.toggle('day', !!day);
  if (day) sub.textContent = t('days.' + day);
}
