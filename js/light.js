// light.js
// What the light is like at an hour of the year: cool in the morning, warm
// before the sun goes down. Pure: the date comes in from outside.

/** When the sun rises and sets in Timișoara by the clock on the wall, within
 *  half an hour or so, which is enough for a colour. In hours. */
export function sunOf(date) {
  const day = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 1)) / 864e5;
  const winter = Math.cos((2 * Math.PI * (day + 10)) / 365); // 1 on the shortest day
  return { rise: 6.8 + 1.1 * winter, set: 19 - 2.4 * winter };
}
/** dimineata, zi, amurg or noapte. */
export function lightOf(date) {
  const hour = date.getHours() + date.getMinutes() / 60;
  const { rise, set } = sunOf(date);
  if (hour < rise - 0.5 || hour >= set + 1) return 'noapte';
  if (hour < rise + 2.5) return 'dimineata';
  return hour < set - 1.5 ? 'zi' : 'amurg';
}
