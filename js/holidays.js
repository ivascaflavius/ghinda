// holidays.js
// What time of the year it is, for the things that only turn up then.

const DAY = 864e5;
const at = (y, m, d) => Date.UTC(y, m - 1, d);

/** Easter Sunday, [Orthodox, Catholic and Protestant]: both are kept in Ardeal. */
export function easters(year) {
  const d = (19 * (year % 19) + 15) % 30;
  const e = (2 * (year % 4) + 4 * (year % 7) - d + 34) % 7;
  const old = at(year, Math.floor((d + e + 114) / 31), ((d + e + 114) % 31) + 1) + 13 * DAY; // from the Julian calendar, until 2099
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return [old, at(year, Math.floor(n / 31), (n % 31) + 1)];
}

// The feasts of the village, from winter to winter: when each is on, given the
// year's two Easters. Christmas and Easter bring food of their own to the table.
const from = (m, d, m2, d2) => (y, today) => today >= at(y, m, d) && today <= at(y, m2, d2);
const near = (first, last) => (y, today) => easters(y).some((sunday) => today >= sunday + first * DAY && today <= sunday + last * DAY);
export const FEASTS = {
  farsang: near(-57, -48), martisor: from(3, 1, 3, 9), pasti: near(-1, 6), sangeorz: from(4, 21, 4, 25), sambra: from(5, 3, 5, 18), rusalii: near(47, 51),
  sanziene: from(6, 21, 6, 26), cununa: from(7, 5, 7, 31), prune: from(8, 28, 9, 20), cules: from(9, 25, 10, 20), andrei: from(11, 28, 11, 30),
  nicolae: from(12, 4, 12, 6), ignat: from(12, 17, 12, 19), craciun: (y, today) => today >= at(y, 12, 20) || today <= at(y, 1, 7),
};
/** Which feast it is today, or null. Easter goes before what falls on it. */
export function feastOf(date) {
  const y = date.getFullYear();
  const today = at(y, date.getMonth() + 1, date.getDate());
  return FEASTS.pasti(y, today) ? 'pasti' : Object.keys(FEASTS).find((id) => FEASTS[id](y, today)) ?? null;
}

/** What's in the bowl: before Easter there are still last autumn's apples. */
export function bowlOf(date) {
  const today = at(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const { name } = seasonOf(date);
  return name === 'primavara' && today < Math.min(...easters(date.getFullYear())) - DAY ? 'iarna' : name;
}

export const SEASONS = ['iarna', 'primavara', 'vara', 'toamna'];
export function seasonOf(date) {
  const [y, m, d] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  const today = at(y, m, d);
  return {
    name: SEASONS[Math.floor((m % 12) / 3)],
    snow: m === 12 || m <= 2,
    carols: (m === 12 && d >= 20) || (m === 1 && d <= 7),
    eggs: easters(y).some((sunday) => today >= sunday - DAY && today < sunday + 7 * DAY),
  };
}
