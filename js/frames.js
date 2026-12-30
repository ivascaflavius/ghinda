// frames.js
// A screen changes its own pace: 120 times a second when it's touched, 24 when
// nothing moves. So a frame is late only next to those around it, before and after.
// If every one of them is slow, that can't be told from a slow screen.
export const AROUND = 15;
const PACES = [120, 96, 90, 60, 48, 30, 24, 20, 10];
const usual = (gaps) => [...gaps].sort((a, b) => a - b)[gaps.length >> 1];
/** How many frames were missed at the one in the middle. */
export function missed(gaps) {
  const middle = gaps[gaps.length >> 1];
  const pace = usual(gaps);
  return middle > pace * 1.5 ? Math.round(middle / pace) - 1 : 0;
}
export const paceOf = (gaps) => PACES.reduce((best, hz) => (Math.abs(1000 / usual(gaps) - hz) < Math.abs(1000 / usual(gaps) - best) ? hz : best));
