// hosts.js
// "Acasă la gazdă": the house rules of whoever was asked to the table. They go
// with what each of them is like, and aren't meant as the rules of a region.

const HOSTS = {
  florea: { cruce: { bidAfter: 3, maxBid: 6 }, american: { sameRank: true } },
  vasile: { cruce: { callOn: 'any' }, american: { sameRank: true, twosDraw: false } },
  patru: { cruce: { maxBid: 6, leadByTwo: true }, american: { sameRank: true, sayLast: true } },
  ileana: { cruce: { mustBeat: true }, american: { sayLast: true } },
  hans: { cruce: { mustBeat: true, leadByTwo: true }, american: { sayLast: true, drawUntil: false } },
  aron: { cruce: { callOn: 'any', mustBeat: true }, american: { twosDraw: false } },
};

/** Which rules differ from the usual ones at somebody's house. */
export const rulesAt = (id, game) => HOSTS[id]?.[game] ?? {};
/** All the house rules there: the usual ones, with theirs on top. */
export const houseAt = (id, kind) => Object.fromEntries(kind.house.map((name) => [name, rulesAt(id, kind.id)[name] ?? kind.Rules.DEFAULTS[name]]));
