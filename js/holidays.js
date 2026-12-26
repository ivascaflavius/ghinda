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

export function seasonOf(date) {
  const [y, m, d] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  const today = at(y, m, d);
  return {
    snow: m === 12 || m <= 2,
    carols: (m === 12 && d >= 20) || (m === 1 && d <= 7),
    eggs: easters(y).some((sunday) => today >= sunday - DAY && today < sunday + 7 * DAY),
  };
}
